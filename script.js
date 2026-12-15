// EduMap Banda Aceh - WebGIS pendidikan
// Data utama dibaca dari data/sekolah.geojson.

const BANDA_ACEH_CENTER = [5.5483, 95.3238];
const DEFAULT_ZOOM = 13;

const map = L.map("map").setView(BANDA_ACEH_CENTER, DEFAULT_ZOOM);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
}).addTo(map);

const markerLayer = L.layerGroup().addTo(map);
let allSchools = [];
let visibleSchools = [];
let markerById = new Map();

const COLORS = {
  SD: "#2586c8", SMP: "#8c63c7", SMA: "#e19a35",
  SMK: "#d65c70", LAINNYA: "#6b8791"
};

function normalizeCategory(properties = {}) {
  const raw = [
    properties.jenjang, properties.kategori, properties.type,
    properties.school_type, properties.education, properties.name
  ].filter(Boolean).join(" ").toLowerCase();

  if (/\b(smk|vocational)\b/.test(raw)) return "SMK";
  if (/\b(smp|mts|junior)\b/.test(raw)) return "SMP";
  if (/\b(sma|ma\b|senior|high school)\b/.test(raw)) return "SMA";
  if (/\b(sd|mi\b|elementary|primary)\b/.test(raw)) return "SD";
  return "LAINNYA";
}

function getSchoolName(properties = {}) {
  return properties.name || properties.nama || properties["name:id"] ||
    properties.operator || "Sekolah tanpa nama";
}

function getAddress(properties = {}) {
  const parts = [
    properties["addr:street"], properties["addr:suburb"],
    properties["addr:city"], properties.alamat
  ].filter(Boolean);
  return parts.length ? parts.join(", ") : "Alamat belum tersedia";
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}

function makeMarker(feature, index) {
  const p = feature.properties || {};
  const category = normalizeCategory(p);
  const name = getSchoolName(p);
  const address = getAddress(p);
  const color = COLORS[category];

  const marker = L.circleMarker(
    [feature.geometry.coordinates[1], feature.geometry.coordinates[0]],
    { radius: 7, color: "#ffffff", weight: 2, fillColor: color, fillOpacity: 0.95 }
  );

  marker.bindPopup(`
    <div class="popup-title">${escapeHTML(name)}</div>
    <div class="popup-line">${escapeHTML(address)}</div>
    <span class="popup-tag">${category === "LAINNYA" ? "Kategori belum diketahui" : category}</span>
  `);

  const id = String(index);
  markerById.set(id, marker);
  return { id, marker, name, address, category, properties: p };
}

function updateStatistics(items) {
  document.getElementById("totalCount").textContent = items.length;
  document.getElementById("sdCount").textContent = items.filter(x => x.category === "SD").length;
  document.getElementById("smpCount").textContent = items.filter(x => x.category === "SMP").length;
  document.getElementById("smaCount").textContent = items.filter(x => ["SMA", "SMK"].includes(x.category)).length;
}

function selectedCategories() {
  return [...document.querySelectorAll(".category-filter:checked")].map(el => el.value);
}

function render() {
  const query = document.getElementById("searchInput").value.trim().toLowerCase();
  const categories = selectedCategories();

  visibleSchools = allSchools.filter(school =>
    categories.includes(school.category) &&
    `${school.name} ${school.address}`.toLowerCase().includes(query)
  );

  markerLayer.clearLayers();
  const list = document.getElementById("schoolList");
  list.innerHTML = "";
  markerById.clear();

  visibleSchools.forEach((school, index) => {
    const marker = L.circleMarker(
      [school.lat, school.lng],
      { radius: 7, color: "#fff", weight: 2, fillColor: COLORS[school.category], fillOpacity: 0.95 }
    );
    marker.bindPopup(`
      <div class="popup-title">${escapeHTML(school.name)}</div>
      <div class="popup-line">${escapeHTML(school.address)}</div>
      <span class="popup-tag">${school.category === "LAINNYA" ? "Kategori belum diketahui" : school.category}</span>
    `);
    marker.addTo(markerLayer);
    markerById.set(String(index), marker);

    const item = document.createElement("button");
    item.type = "button";
    item.className = "school-item";
    item.innerHTML = `
      <span class="school-marker" style="background:${COLORS[school.category]}"></span>
      <span><strong>${escapeHTML(school.name)}</strong><small>${school.category} · ${escapeHTML(school.address)}</small></span>
    `;
    item.addEventListener("click", () => {
      map.setView([school.lat, school.lng], 17);
      marker.openPopup();
    });
    list.appendChild(item);
  });

  if (visibleSchools.length === 0) {
    list.innerHTML = '<div class="empty-state">Tidak ada sekolah yang cocok. Coba ubah kata kunci atau filter.</div>';
  }

  document.getElementById("resultCount").textContent = `${visibleSchools.length} hasil`;
  updateStatistics(visibleSchools);
}

function getFeaturePoint(feature) {
  if (!feature || !feature.geometry || !feature.geometry.coordinates) return null;
  const geometry = feature.geometry;
  let points = [];

  // GeoJSON Point: [longitude, latitude]
  if (geometry.type === "Point") {
    points = [geometry.coordinates];
  } else {
    // Ways/areas may be exported as LineString, Polygon or MultiPolygon.
    // Use the average of their coordinate vertices as a representative map point.
    const collect = value => {
      if (Array.isArray(value) && value.length >= 2 &&
          typeof value[0] === "number" && typeof value[1] === "number") {
        points.push(value);
      } else if (Array.isArray(value)) {
        value.forEach(collect);
      }
    };
    collect(geometry.coordinates);
  }

  if (!points.length) return null;
  const valid = points.filter(point =>
    Number.isFinite(point[0]) && Number.isFinite(point[1]) &&
    point[1] >= -90 && point[1] <= 90 &&
    point[0] >= -180 && point[0] <= 180
  );
  if (!valid.length) return null;

  const lng = valid.reduce((sum, point) => sum + point[0], 0) / valid.length;
  const lat = valid.reduce((sum, point) => sum + point[1], 0) / valid.length;
  return { lat, lng };
}

async function loadData() {
  const list = document.getElementById("schoolList");
  try {
    const response = await fetch("data/sekolah.geojson");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const geojson = await response.json();
    if (geojson.type !== "FeatureCollection" || !Array.isArray(geojson.features)) {
      throw new Error("Format GeoJSON harus berupa FeatureCollection.");
    }

    allSchools = geojson.features.map(feature => {
      const point = getFeaturePoint(feature);
      if (!point) return null;
      return {
        name: getSchoolName(feature.properties || {}),
        address: getAddress(feature.properties || {}),
        category: normalizeCategory(feature.properties || {}),
        lat: point.lat,
        lng: point.lng,
        properties: feature.properties || {}
      };
    }).filter(Boolean);

    render();

    if (allSchools.length) {
      const bounds = L.latLngBounds(allSchools.map(s => [s.lat, s.lng]));
      map.fitBounds(bounds, { padding: [35, 35], maxZoom: 15 });
      document.getElementById("dataNotice").innerHTML =
        `<strong>Data berhasil dimuat:</strong> ${allSchools.length} objek sekolah/lokasi ditemukan dalam GeoJSON. Periksa kembali cakupan wilayah dan atribut datanya.`;
    } else {
      list.innerHTML = '<div class="empty-state">GeoJSON berhasil dibaca, tetapi belum berisi objek sekolah. Tambahkan data sekolah ke data/sekolah.geojson.</div>';
    }
  } catch (error) {
    console.error("Gagal memuat GeoJSON:", error);
    list.innerHTML = `<div class="empty-state">Data belum dapat dimuat.<br>Pastikan file <b>data/sekolah.geojson</b> tersedia dan aplikasi dibuka melalui server lokal, bukan dengan klik dua kali file HTML.<br><br>${escapeHTML(error.message)}</div>`;
    document.getElementById("dataNotice").innerHTML =
      "<strong>Data belum dimuat.</strong> Periksa file GeoJSON dan jalankan proyek melalui Live Server atau server lokal.";
  }
}

document.getElementById("searchInput").addEventListener("input", render);
document.querySelectorAll(".category-filter").forEach(input => input.addEventListener("change", render));
document.getElementById("resetBtn").addEventListener("click", () => {
  document.getElementById("searchInput").value = "";
  document.querySelectorAll(".category-filter").forEach(input => input.checked = true);
  render();
});
document.getElementById("zoomAreaBtn").addEventListener("click", () => {
  if (allSchools.length) {
    map.fitBounds(L.latLngBounds(allSchools.map(s => [s.lat, s.lng])), { padding: [35, 35], maxZoom: 15 });
  } else {
    map.setView(BANDA_ACEH_CENTER, DEFAULT_ZOOM);
  }
});
document.getElementById("locateBtn").addEventListener("click", () => {
  if (!navigator.geolocation) {
    alert("Browser ini tidak mendukung fitur lokasi.");
    return;
  }
  navigator.geolocation.getCurrentPosition(
    position => {
      const point = [position.coords.latitude, position.coords.longitude];
      map.setView(point, 16);
      L.marker(point).addTo(map).bindPopup("Lokasi perangkat Anda").openPopup();
    },
    () => alert("Lokasi tidak dapat diakses. Periksa izin lokasi pada browser.")
  );
});

loadData();
