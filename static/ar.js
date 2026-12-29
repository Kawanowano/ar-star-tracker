(() => {
  const $ = (selector) => document.querySelector(selector);
  const video = $('#camera'), pointer = $('#pointer'), lock = $('#lock-box');
  const ghostOverlay = $('#ghost-overlay'), ghostContent = $('#ghost-content');
  let socket, stream, target = null, heading = null, pitch = null, beta = null, gamma = null;
  let cameraForward = null, cameraRight = null, cameraUp = null;
  let gpsWatch = null, headingOffset = 0, sensorSource = null, sensorRank = 0;
  let lastSensorAt = null, lastHudTextAt = 0, lastAimMessage = '';
  let ghostSignature = '';
  const EMA_TIME_CONSTANT_MS = 220;
  const HUD_TEXT_INTERVAL_MS = 125;
  // Mobile browsers do not expose the active lens FOV. Use a practical default
  // for the rear wide camera and derive vertical FOV from the screen aspect.
  const CAMERA_HORIZONTAL_FOV_DEG = 52;
  const shortest = (angle) => ((angle + 540) % 360) - 180;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  function setNightMode(enabled) {
    document.body.classList.toggle('night-mode', enabled);
    const button = $('#night-toggle');
    button.textContent = `Night Mode: ${enabled ? 'ON' : 'OFF'}`;
    button.setAttribute('aria-pressed', String(enabled));
    localStorage.setItem('star-tracker-night-mode', enabled ? 'on' : 'off');
  }

  // Circular EMA follows the shortest arc, so north does not jump at 0°/360°.
  function smoothAngle(previous, next, factor) {
    const nextRadians = next * Math.PI / 180;
    if (previous == null) return (next + 360) % 360;
    const previousRadians = previous * Math.PI / 180;
    const x = Math.cos(previousRadians) * (1 - factor) + Math.cos(nextRadians) * factor;
    const y = Math.sin(previousRadians) * (1 - factor) + Math.sin(nextRadians) * factor;
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  }

  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  function normalize(vector) {
    const length = Math.hypot(...vector);
    return length > 1e-8 ? vector.map((value) => value / length) : null;
  }
  function blendVector(previous, next, factor) {
    if (!previous) return next;
    return normalize(previous.map((value, index) => value * (1 - factor) + next[index] * factor)) || next;
  }
  function multiplyQuaternion(a, b) {
    return [
      a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
      a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
      a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
      a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
    ];
  }
  function orientationQuaternion(alphaDegrees, betaDegrees, gammaDegrees) {
    const half = Math.PI / 360;
    const a = alphaDegrees * half, b = betaDegrees * half, g = gammaDegrees * half;
    const qz = [Math.cos(a), 0, 0, Math.sin(a)];
    const qx = [Math.cos(b), Math.sin(b), 0, 0];
    const qy = [Math.cos(g), 0, Math.sin(g), 0];
    return multiplyQuaternion(multiplyQuaternion(qz, qx), qy);
  }
  function rotateByQuaternion(vector, quaternion) {
    const [w, x, y, z] = quaternion, [vx, vy, vz] = vector;
    const tx = 2 * (y * vz - z * vy), ty = 2 * (z * vx - x * vz), tz = 2 * (x * vy - y * vx);
    return [vx + w * tx + (y * tz - z * ty), vy + w * ty + (z * tx - x * tz), vz + w * tz + (x * ty - y * tx)];
  }
  function setCameraOrientation(alpha, nextBeta, nextGamma, factor) {
    const angle = screen.orientation?.angle || 0;
    const quaternion = orientationQuaternion(alpha - angle, nextBeta, nextGamma);
    const forward = normalize(rotateByQuaternion([0, 0, -1], quaternion));
    const right = normalize(rotateByQuaternion([1, 0, 0], quaternion));
    if (!forward || !right) return;

    cameraForward = blendVector(cameraForward, forward, factor);
    let filteredRight = blendVector(cameraRight, right, factor);
    filteredRight = normalize(filteredRight.map((value, index) => value - dot(filteredRight, cameraForward) * cameraForward[index])) || right;
    cameraRight = filteredRight;
    cameraUp = normalize(cross(cameraRight, cameraForward));

    const horizontal = Math.hypot(cameraForward[0], cameraForward[1]);
    if (horizontal > 0.025) {
      const rawHeading = Math.atan2(cameraForward[0], cameraForward[1]) * 180 / Math.PI;
      heading = smoothAngle(heading, rawHeading, factor);
    }
    pitch = Math.asin(Math.max(-1, Math.min(1, cameraForward[2]))) * 180 / Math.PI;
  }

  function svgElement(tag, attributes = {}) {
    const element = document.createElementNS(SVG_NS, tag);
    for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
    return element;
  }

  function setupGhostShape() {
    if (!target) return;
    const signature = `${target.kind}:${target.name}:${target.segments?.length || 0}`;
    if (signature === ghostSignature) return;
    ghostSignature = signature;
    ghostContent.replaceChildren();
    const shape = svgElement('g', { class: 'ghost-shape' });
    ghostContent.append(shape);

    if (target.kind === 'constellation' && target.segments?.length) {
      const stars = new Map();
      target.segments.forEach((segment, index) => {
        shape.append(svgElement('line', { class: 'ghost-line', 'data-segment': index }));
        for (const side of ['from', 'to']) {
          const name = segment[side];
          if (!stars.has(name)) {
            stars.set(name, svgElement('circle', { class: 'ghost-star', r: '3.3', 'data-star': name }));
            shape.append(stars.get(name));
          }
        }
      });
      const label = svgElement('text', { class: 'ghost-label', 'data-label': 'constellation' });
      label.textContent = target.name;
      shape.append(label);
    } else if (target.kind === 'satellite') {
      shape.append(svgElement('path', { class: 'satellite-trajectory' }));
      const icon = svgElement('g', { class: 'ghost-icon satellite-icon' });
      icon.append(svgElement('rect', { class: 'satellite-panel', x: '-36', y: '-7', width: '19', height: '14', rx: '1' }));
      icon.append(svgElement('rect', { class: 'satellite-panel', x: '17', y: '-7', width: '19', height: '14', rx: '1' }));
      icon.append(svgElement('path', { class: 'satellite-grid', d: 'M-30,-7 V7 M-24,-7 V7 M-18,-7 V7 M23,-7 V7 M29,-7 V7 M17,0 H36 M-36,0 H-17' }));
      icon.append(svgElement('rect', { class: 'satellite-body', x: '-8', y: '-6', width: '16', height: '12', rx: '2' }));
      icon.append(svgElement('path', { class: 'satellite-grid', d: 'M0,-6 V-13 M0,-13 L-4,-17 M0,-13 L4,-17 M0,6 V11' }));
      shape.append(icon);
      const label = svgElement('text', { class: 'ghost-label', 'data-label': 'single' });
      label.textContent = target.name;
      shape.append(label);
    } else {
      const icon = svgElement('g', { class: 'ghost-icon' });
      if (target.name === 'Saturn') {
        icon.append(svgElement('ellipse', { class: 'ghost-ring', cx: '0', cy: '0', rx: '25', ry: '9', transform: 'rotate(-20)' }));
        icon.append(svgElement('circle', { class: 'ghost-planet', cx: '0', cy: '0', r: '13' }));
      } else if (target.kind === 'planet' || target.kind === 'moon' || target.kind === 'sun') {
        if (target.kind === 'sun') icon.append(svgElement('path', { class: 'ghost-sun-rays', d: 'M0,-22 V-17 M0,17 V22 M-22,0 H-17 M17,0 H22 M-15,-15 L-11,-11 M11,11 L15,15 M15,-15 L11,-11 M-11,11 L-15,15' }));
        icon.append(svgElement('circle', { class: 'ghost-planet', cx: '0', cy: '0', r: target.kind === 'sun' ? '13' : '14' }));
        if (target.kind === 'moon') icon.append(svgElement('path', { class: 'ghost-planet-detail', d: 'M3,-12 A13,13 0 1,0 3,12 A9,13 0 0,1 3,-12' }));
        else if (target.kind === 'planet') icon.append(svgElement('path', { class: 'ghost-planet-detail', d: 'M-11,-7 Q0,-13 11,-7 M-13,1 Q0,-4 13,1' }));
      } else {
        icon.append(svgElement('path', { class: 'ghost-star-icon', d: 'M0,-18 L4.5,-5.8 L17,-5.5 L7,2.2 L10.5,15 L0,7.7 L-10.5,15 L-7,2.2 L-17,-5.5 L-4.5,-5.8 Z' }));
        icon.append(svgElement('circle', { class: 'ghost-star-core', cx: '0', cy: '0', r: '3.5' }));
      }
      shape.append(icon);
      const label = svgElement('text', { class: 'ghost-label', 'data-label': 'single' });
      label.textContent = target.name;
      shape.append(label);
    }
  }

  function projectDirection(azimuth, altitude) {
    const width = window.innerWidth, height = window.innerHeight;
    const aspect = width / Math.max(height, 1);
    const halfHorizontal = CAMERA_HORIZONTAL_FOV_DEG * Math.PI / 360;
    const halfVertical = Math.atan(Math.tan(halfHorizontal) / Math.max(aspect, 0.01));
    const az = azimuth * Math.PI / 180, alt = altitude * Math.PI / 180;
    const dx = Math.sin(az) * Math.cos(alt), dy = Math.cos(az) * Math.cos(alt), dz = Math.sin(alt);
    const direction = [dx, dy, dz];
    const forward = dot(direction, cameraForward);
    const right = dot(direction, cameraRight);
    const up = dot(direction, cameraUp);
    if (forward <= 0) return { x: 0, y: 0, forward, right, up, inFrame: false };
    const horizontal = right / forward, vertical = up / forward;
    const x = width / 2 + horizontal / Math.tan(halfHorizontal) * width / 2;
    const y = height / 2 - vertical / Math.tan(halfVertical) * height / 2;
    return { x, y, forward, right, up, inFrame: Math.abs(horizontal) <= Math.tan(halfHorizontal) && Math.abs(vertical) <= Math.tan(halfVertical) };
  }

  function renderGhost() {
    if (!target || target.azimuth == null || heading == null || pitch == null) {
      ghostOverlay.style.display = 'none';
      return;
    }
    ghostOverlay.style.display = 'block';
    ghostOverlay.setAttribute('viewBox', `0 0 ${window.innerWidth} ${window.innerHeight}`);
    setupGhostShape();
    if (target.kind === 'constellation' && target.segments?.length) {
      let anyInFront = false;
      target.segments.forEach((segment, index) => {
        const line = ghostContent.querySelector(`[data-segment="${index}"]`);
        const from = projectDirection(segment.from_azimuth, segment.from_altitude);
        const to = projectDirection(segment.to_azimuth, segment.to_altitude);
        const visible = from.forward > 0 && to.forward > 0;
        line.style.display = visible ? '' : 'none';
        if (visible) {
          line.setAttribute('x1', from.x); line.setAttribute('y1', from.y);
          line.setAttribute('x2', to.x); line.setAttribute('y2', to.y);
          anyInFront = true;
        }
      });
      for (const segment of target.segments) {
        for (const side of ['from', 'to']) {
          const point = projectDirection(segment[`${side}_azimuth`], segment[`${side}_altitude`]);
          const star = ghostContent.querySelector(`[data-star="${CSS.escape(segment[side])}"]`);
          star.style.display = point.forward > 0 ? '' : 'none';
          if (point.forward > 0) { star.setAttribute('cx', point.x); star.setAttribute('cy', point.y); }
        }
      }
      const label = ghostContent.querySelector('[data-label="constellation"]');
      const center = projectDirection(target.azimuth, target.altitude);
      label.style.display = center.forward > 0 ? '' : 'none';
      if (center.forward > 0) { label.setAttribute('x', center.x); label.setAttribute('y', center.y + 30); }
      ghostOverlay.style.visibility = anyInFront ? 'visible' : 'hidden';
    } else {
      const point = projectDirection(target.azimuth, target.altitude);
      const shape = ghostContent.querySelector('.ghost-shape');
      if (target.kind === 'satellite') {
        const path = shape.querySelector('.satellite-trajectory');
        let pathData = '', penDown = false, pathVisible = false;
        for (const sample of target.trajectory || []) {
          const projectedSample = projectDirection(sample.azimuth, sample.altitude);
          if (projectedSample.forward <= 0) { penDown = false; continue; }
          pathData += `${penDown ? 'L' : 'M'}${projectedSample.x.toFixed(1)},${projectedSample.y.toFixed(1)} `;
          penDown = true;
          pathVisible = true;
        }
        path.setAttribute('d', pathData.trim());
        const icon = shape.querySelector('.ghost-icon');
        const label = shape.querySelector('[data-label="single"]');
        icon.style.display = point.forward > 0 ? '' : 'none';
        label.style.display = point.inFrame ? '' : 'none';
        if (point.forward > 0) icon.setAttribute('transform', `translate(${point.x} ${point.y})`);
        if (point.inFrame) { label.setAttribute('x', point.x); label.setAttribute('y', point.y + 39); }
        shape.style.display = point.inFrame || pathVisible ? '' : 'none';
        ghostOverlay.style.visibility = point.inFrame || pathVisible ? 'visible' : 'hidden';
      } else {
        shape.style.display = point.inFrame ? '' : 'none';
        if (point.inFrame) {
        const icon = shape.querySelector('.ghost-icon');
        const label = shape.querySelector('[data-label="single"]');
        icon.setAttribute('transform', `translate(${point.x} ${point.y})`);
        label.setAttribute('x', point.x); label.setAttribute('y', point.y + 39);
        }
        ghostOverlay.style.visibility = point.inFrame ? 'visible' : 'hidden';
      }
    }
  }
  function connect() {
    socket = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
    socket.onopen = () => { $('#sensor-status').textContent = 'TERHUBUNG · MENUNGGU TARGET'; startGps(); };
    socket.onclose = () => { $('#sensor-status').textContent = 'KONEKSI TERPUTUS'; setTimeout(connect, 1500); };
    socket.onmessage = ({ data }) => {
      const message = JSON.parse(data);
      if (message.type === 'hello') {
        target = message.target ? { name: message.target } : null;
        updateTarget();
      } else if (message.type === 'target') {
        target = message.name ? { name: message.name } : null; updateTarget();
      } else if (message.type === 'target_position') {
        if (!target || target.name === message.target.name) { target = message.target; updateTarget(); aim(); }
      }
    };
  }
  function startGps() {
    if (!navigator.geolocation) { $('#gps-indicator').textContent = 'GPS OFF'; return; }
    gpsWatch = navigator.geolocation.watchPosition(({ coords }) => {
      $('#gps-indicator').textContent = `GPS ${coords.accuracy < 100 ? 'OK' : '±' + Math.round(coords.accuracy) + 'm'}`;
      if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: 'location', latitude: coords.latitude, longitude: coords.longitude, altitude: coords.altitude || 0 }));
    }, () => { $('#gps-indicator').textContent = 'IZINKAN GPS'; }, { enableHighAccuracy: true, maximumAge: 3000 });
  }
  async function start() {
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Kamera perlu HTTPS atau localhost. Buka melalui adb reverse tcp:8000 tcp:8000.');
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      video.srcObject = stream;
      if (window.DeviceOrientationEvent && typeof window.DeviceOrientationEvent.requestPermission === 'function') {
        const result = await window.DeviceOrientationEvent.requestPermission();
        if (result !== 'granted') throw new Error('Izin kompas belum diberikan.');
      }
      // Use Android Chrome's absolute stream whenever available. A rank check
      // prevents a later relative event from overriding an absolute compass.
      window.addEventListener('deviceorientationabsolute', (event) => onOrientation(event, 'absolute'), true);
      window.addEventListener('deviceorientation', (event) => {
        if (event.absolute === true) onOrientation(event, 'absolute');
        else onOrientation(event, event.webkitCompassHeading != null ? 'webkit' : 'relative');
      }, true);
      $('#start-ar').hidden = true; $('#sensor-status').textContent = 'SENSOR AKTIF'; $('#ar-message').textContent = 'Arahkan kamera ke target';
    } catch (error) { $('#ar-message').textContent = error.message || 'Kamera atau sensor tidak dapat diaktifkan.'; }
  }
  function onOrientation(event, requestedSource) {
    const source = requestedSource === 'absolute' || event.absolute === true ? 'absolute' : requestedSource;
    let alpha;
    if (source === 'webkit' && event.webkitCompassHeading != null) alpha = 360 - event.webkitCompassHeading;
    else if (event.alpha != null) alpha = event.alpha;
    else return;
    const rank = source === 'absolute' ? 3 : source === 'webkit' ? 2 : 1;
    if (rank < sensorRank) return;
    if (rank > sensorRank) {
      sensorRank = rank;
      sensorSource = source;
      lastSensorAt = null;
      heading = pitch = beta = gamma = null;
      cameraForward = cameraRight = cameraUp = null;
    }
    const nextBeta = event.beta ?? 90;
    const nextGamma = event.gamma ?? 0;
    const now = performance.now();
    const elapsed = lastSensorAt == null ? 50 : Math.max(16, Math.min(100, now - lastSensorAt));
    const factor = 1 - Math.exp(-elapsed / EMA_TIME_CONSTANT_MS);
    lastSensorAt = now;
    setCameraOrientation(alpha - headingOffset, nextBeta, nextGamma, factor);
    beta = nextBeta;
    gamma = nextGamma;
  }
  function formatDistance(item) {
    const number = (value, digits = 1) => Number(value).toLocaleString('id-ID', {
      minimumFractionDigits: digits, maximumFractionDigits: digits,
    });
    if (item?.distance_ly != null) return `${item.kind === 'constellation' ? '~' : ''}${number(item.distance_ly)} Tahun Cahaya`;
    if (item?.distance_au != null) return `${number(item.distance_km / 1e6)} juta km (${number(item.distance_au, 2)} AU)`;
    if (item?.distance_km != null) return `${number(item.distance_km, 0)} km`;
    return '';
  }

  function formatTargetPosition(item) {
    if (item?.azimuth == null) return 'Menghitung posisi…';
    let position = `AZ ${item.azimuth.toFixed(1)}°  /  ALT ${item.altitude.toFixed(1)}°`;
    if (item.kind === 'satellite') position += `  ·  ORBIT ${item.orbit_altitude_km.toFixed(0)} km`;
    return position;
  }

  function updateTarget() {
    $('#ar-target-name').textContent = target?.name || 'Pilih target di dashboard';
    $('#ar-target-position').textContent = target?.azimuth != null ? formatTargetPosition(target) : target ? 'Menghitung posisi…' : 'Hubungkan melalui Wi-Fi yang sama';
    let detail = formatDistance(target);
    if (target?.kind === 'satellite') detail += ` · ${target.sunlit ? 'Terkena sinar Matahari' : 'Dalam bayangan'}`;
    $('#ar-target-distance').textContent = detail ? `Jarak ${detail}` : '';
    if (!target) {
      lock.classList.remove('locked'); pointer.style.display = 'none';
      ghostOverlay.style.display = 'none'; ghostSignature = '';
    } else setupGhostShape();
  }
  function aim(now) {
    if (target?.azimuth == null || heading == null || pitch == null) { renderGhost(); return; }
    const azDiff = shortest(target.azimuth - heading), altDiff = target.altitude - pitch;
    const projected = projectDirection(target.azimuth, target.altitude);
    const inside = projected.inFrame;
    const altitudeRadians = target.altitude * Math.PI / 180;
    const azimuthRadians = target.azimuth * Math.PI / 180;
    const targetDirection = [Math.sin(azimuthRadians) * Math.cos(altitudeRadians), Math.cos(azimuthRadians) * Math.cos(altitudeRadians), Math.sin(altitudeRadians)];
    const separation = Math.acos(Math.max(-1, Math.min(1, dot(targetDirection, cameraForward)))) * 180 / Math.PI;
    const locked = separation <= 5;
    lock.classList.toggle('locked', locked);
    ghostOverlay.classList.toggle('locked', locked);
    renderGhost();
    if (inside) pointer.style.display = 'none';
    else {
      pointer.style.display = 'block';
      let horizontal = projected.right, vertical = projected.up;
      if (Math.hypot(horizontal, vertical) < 1e-5) {
        horizontal = Math.sin(azDiff * Math.PI / 180);
        vertical = Math.sin(altDiff * Math.PI / 180);
        if (Math.hypot(horizontal, vertical) < 1e-5) horizontal = 1;
      }
      const angle = Math.atan2(vertical, horizontal);
      pointer.style.left = `${50 + Math.cos(angle) * 39}%`;
      pointer.style.top = `${50 - Math.sin(angle) * 38}%`;
      pointer.style.transform = `translate(-50%,-50%) rotate(${-angle * 180 / Math.PI}deg)`;
    }
    const aimMessage = locked ? 'TARGET TERKUNCI · DALAM TOLERANSI 5°' : inside ? 'Dekatkan bidikan ke target' : 'Ikuti panah untuk menemukan target';
    if (aimMessage !== lastAimMessage) {
      $('#ar-message').textContent = aimMessage;
      lastAimMessage = aimMessage;
    }

    // Keep the moving graphics responsive while changing numeric text at 8 Hz.
    if (now - lastHudTextAt >= HUD_TEXT_INTERVAL_MS) {
      $('#aim-readout').textContent = `ΔAz ${azDiff >= 0 ? '+' : ''}${azDiff.toFixed(1)}°   ΔAlt ${altDiff >= 0 ? '+' : ''}${altDiff.toFixed(1)}°`;
      const northReference = sensorSource === 'absolute' ? 'UTARA SEJATI' : sensorSource === 'webkit' ? 'KOMPAS MAG' : 'KOMPAS REL';
      $('#sensor-status').textContent = `KOMPAS ${heading.toFixed(1)}° · ${northReference}`;
      lastHudTextAt = now;
    }
  }

  function renderFrame(now) {
    aim(now);
    requestAnimationFrame(renderFrame);
  }

  window.addEventListener('resize', () => {
    ghostOverlay.setAttribute('viewBox', `0 0 ${window.innerWidth} ${window.innerHeight}`);
  });

  $('#start-ar').addEventListener('click', start);
  function changeCompassOffset(change) {
    headingOffset = Math.max(-30, Math.min(30, headingOffset + change));
    $('#compass-offset').textContent = `${headingOffset > 0 ? '+' : ''}${headingOffset}°`;
  }
  $('#offset-minus').addEventListener('click', () => changeCompassOffset(-2));
  $('#offset-plus').addEventListener('click', () => changeCompassOffset(2));
  $('#night-toggle').addEventListener('click', () => setNightMode(!document.body.classList.contains('night-mode')));
  setNightMode(localStorage.getItem('star-tracker-night-mode') === 'on');
  requestAnimationFrame(renderFrame);
  connect();
})();
