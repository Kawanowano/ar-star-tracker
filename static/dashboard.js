(() => {
  const $ = (selector) => document.querySelector(selector);
  const list = $('#object-list');
  const input = $('#search');
  let objects = [], target = null, socket;
  let cityMode = localStorage.getItem('star-tracker-city-filter') === 'on';
  const kindName = { star: 'BINTANG', planet: 'PLANET', constellation: 'RASI BINTANG', satellite: 'SATELIT', moon: 'BULAN', sun: 'MATAHARI' };
  function setNightMode(enabled) {
    document.body.classList.toggle('night-mode', enabled);
    const button = $('#night-toggle');
    button.textContent = `Night Mode: ${enabled ? 'ON' : 'OFF'}`;
    button.setAttribute('aria-pressed', String(enabled));
    localStorage.setItem('star-tracker-night-mode', enabled ? 'on' : 'off');
  }
  function setCityMode(enabled) {
    cityMode = enabled;
    const button = $('#city-filter');
    button.setAttribute('aria-pressed', String(enabled));
    button.querySelector('.toggle-state').textContent = enabled ? 'ON' : 'OFF';
    localStorage.setItem('star-tracker-city-filter', enabled ? 'on' : 'off');
    render();
  }
  function brightnessLabel(obj) {
    if (obj.kind === 'constellation') return 'Pola rasi';
    if (obj.kind === 'satellite') return 'SATELIT LIVE';
    if (obj.magnitude <= 1) return 'Sangat Terang';
    if (obj.magnitude <= 3.5) return 'Cukup Terang';
    return 'Redup / Area Gelap';
  }
  function formatDistance(obj) {
    const number = (value, digits = 1) => Number(value).toLocaleString('id-ID', { maximumFractionDigits: digits, minimumFractionDigits: digits });
    if (obj.distance_ly != null) return `${obj.kind === 'constellation' ? '~' : ''}${number(obj.distance_ly)} Tahun Cahaya`;
    if (obj.distance_au != null) return `${number(obj.distance_km / 1e6)} juta km (${number(obj.distance_au, 2)} AU)`;
    if (obj.distance_km != null) return `${number(obj.distance_km, 0)} km`;
    return 'Jarak —';
  }
  function detailText(obj) {
    const coordinates = `${kindName[obj.kind]} · Az ${obj.azimuth.toFixed(1)}° · Alt ${obj.altitude.toFixed(1)}° · ${formatDistance(obj)}`;
    if (obj.kind === 'satellite') return `${coordinates} · Orbit ${obj.orbit_altitude_km.toFixed(0)} km · ${obj.sunlit ? 'terkena Matahari' : 'dalam bayangan'}`;
    return coordinates;
  }
  function connect() {
    socket = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
    socket.onopen = () => { $('#status-dot').classList.add('online'); $('#connection-text').textContent = 'Terhubung'; locate(); };
    socket.onclose = () => { $('#status-dot').classList.remove('online'); $('#connection-text').textContent = 'Terputus · menyambungkan ulang'; setTimeout(connect, 1500); };
    socket.onmessage = ({ data }) => {
      const message = JSON.parse(data);
      if (message.type === 'hello') {
        if (message.target) setTarget(message.target);
      } else if (message.type === 'sky') {
        objects = message.objects; render();
        if (target) {
          const active = objects.find((item) => item.name === target);
          if (active) $('#target-detail').textContent = detailText(active);
        }
        $('#updated-at').textContent = `DIPERBARUI ${new Date(message.timestamp).toLocaleTimeString('id-ID')}`;
        if (message.sky_state) {
          const sun = message.sky_state.sun_altitude;
          $('#sky-condition').textContent = `${message.sky_state.name.toLocaleUpperCase('id')} · MATAHARI ${sun >= 0 ? '+' : ''}${sun.toFixed(1)}°`;
          $('#sky-condition').dataset.state = message.sky_state.name.toLowerCase();
        }
        $('#location-notice').hidden = true;
      } else if (message.type === 'target') setTarget(message.name);
      else if (message.type === 'error') notice(message.message);
    };
  }
  function locate() {
    if (!navigator.geolocation) return notice('Browser ini tidak menyediakan GPS.');
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      socket?.readyState === WebSocket.OPEN && socket.send(JSON.stringify({ type: 'location', latitude: coords.latitude, longitude: coords.longitude, altitude: coords.altitude || 0 }));
      $('#location-notice').textContent = `Lokasi ${coords.latitude.toFixed(3)}°, ${coords.longitude.toFixed(3)}° · menunggu data langit…`;
    }, () => notice('Izin lokasi diperlukan untuk menghitung langit di tempat Anda.'), { enableHighAccuracy: true, timeout: 15000 });
  }
  function notice(text) { $('#location-notice').hidden = false; $('#location-notice').textContent = text; }
  function setTarget(name) {
    target = name; $('#selected-name').textContent = name || 'Belum dipilih';
    const obj = objects.find((item) => item.name === name);
    $('#target-detail').textContent = obj ? detailText(obj) : name ? 'Target aktif pada perangkat AR.' : 'Pilih bintang, planet, atau rasi di daftar.';
    render();
  }
  function render() {
    const query = input.value.trim().toLocaleLowerCase('id');
    const filtered = objects.filter((obj) => {
      if (cityMode && obj.kind !== 'satellite' && !(obj.altitude >= 10 && obj.magnitude != null && obj.magnitude <= 3.5)) return false;
      return obj.name.toLocaleLowerCase('id').includes(query);
    });
    $('#object-count').textContent = cityMode ? `${filtered.length}/${objects.length}` : objects.length;
    list.replaceChildren();
    if (!filtered.length) {
      list.innerHTML = `<div class="empty">${cityMode ? 'Tidak ada objek yang memenuhi filter langit kota saat ini.' : 'Belum ada objek yang cocok atau terlihat.'}</div>`;
      return;
    }
    for (const obj of filtered) {
      const button = document.createElement('button'); button.className = `object-row ${target === obj.name ? 'active' : ''}`;
      const icon = obj.kind === 'satellite' ? '⌁' : obj.kind === 'moon' ? '◐' : obj.kind === 'sun' || obj.kind === 'planet' ? '◉' : obj.kind === 'constellation' ? '⌘' : '✦';
      const badgeClass = obj.kind === 'satellite' ? 'satellite' : obj.kind === 'constellation' ? 'pattern' : obj.magnitude <= 1 ? 'bright' : obj.magnitude <= 3.5 ? 'medium' : 'dim';
      button.innerHTML = `<span class="object-icon ${obj.kind}">${icon}</span><span class="object-name"><b></b><small>${kindName[obj.kind]}</small></span><span class="brightness-badge ${badgeClass}"></span><span class="object-coord"><b>${obj.kind === 'constellation' ? 'RASI' : `AZ ${obj.azimuth.toFixed(1)}°`}</b><small>ALT ${obj.altitude.toFixed(1)}°${obj.magnitude != null ? ` · MAG ${obj.magnitude.toFixed(1)}` : ''}</small><small class="object-distance"></small></span><span class="row-arrow">↗</span>`;
      button.querySelector('.object-name b').textContent = obj.name;
      button.querySelector('.brightness-badge').textContent = brightnessLabel(obj);
      const distance = formatDistance(obj);
      const orbit = obj.kind === 'satellite' ? ` · Orbit ${obj.orbit_altitude_km.toFixed(0)} km · ${obj.sunlit ? 'SUNLIT' : 'SHADOW'}` : '';
      button.querySelector('.object-distance').textContent = `${distance}${orbit}`;
      button.onclick = () => socket?.readyState === WebSocket.OPEN && socket.send(JSON.stringify({ type: 'select_target', name: obj.name }));
      list.append(button);
    }
  }
  input.addEventListener('input', render);
  $('#night-toggle').addEventListener('click', () => setNightMode(!document.body.classList.contains('night-mode')));
  $('#city-filter').addEventListener('click', () => setCityMode(!cityMode));
  setNightMode(localStorage.getItem('star-tracker-night-mode') === 'on');
  setCityMode(cityMode);
  $('#clear-target').onclick = () => socket?.readyState === WebSocket.OPEN && socket.send(JSON.stringify({ type: 'select_target', name: null }));
  connect();
})();
