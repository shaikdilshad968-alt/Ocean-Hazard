/* ==========================================================================
   OCEANSHIELD – SMART OCEAN SAFETY: APPLICATION LOGIC
   Handles: State Routing, Interactive Maps, Chart.js, Simulated Feeds, Forms
   ========================================================================== */

// --------------------------------------------------------------------------
// 1. MOCK DATABASE & LOCAL SYSTEM DATA STORES
// --------------------------------------------------------------------------
let currentUser = {
  name: "Dilshad Shaik",
  role: "Reporter", // Reporter or Authority
  email: "dilshad@oceanshield.org"
};

// Seeded Incident Reports Data
let hazardsData = [
  {
    id: "OS-9402",
    title: "High Waves Surge",
    type: "High Waves",
    location: "Kochi Reef Breakwater Outer Channel",
    coords: [9.9312, 76.2673],
    severity: "High",
    time: "15 mins ago",
    description: "Massive swell waves measured exceeding 4.8 meters near the outer harbor navigation channels. Breakwater blocks are partially submerged. Small vessels must postpone channel navigation.",
    waveHeight: "4.8 meters",
    windSpeed: "26 knots (NW)",
    seaCondition: "Violent Swell / High Turbulence",
    reporterName: "Joseph Rajesh",
    reporterRole: "Verified Reporter",
    safetyGuide: "Vessels under 15m are barred from traversing the reef channels. Mooring lines must be checked.",
    image: "https://images.unsplash.com/photo-1505118380757-91f5f5632de0?auto=format&fit=crop&w=800&q=80",
    verified: { photo: true, gps: true, authority: true, consensus: 100 }
  },
  {
    id: "OS-8172",
    title: "Crude Oil Spill",
    type: "Oil Spill",
    location: "Visakhapatnam Outer Basin Anchorage",
    coords: [17.6868, 83.2185],
    severity: "Medium",
    time: "1 hour ago",
    description: "A dark chemical/crude oil slick spreading northeast. Estimated coverage 200m x 750m. Port control has been informed to mobilize oil-spill booms.",
    waveHeight: "1.3 meters",
    windSpeed: "11 knots (SW)",
    seaCondition: "Calm / Heavy Sheen Sheet",
    reporterName: "Lt. Cmdr. Amit Joshi",
    reporterRole: "Authority Desk",
    safetyGuide: "Keep clear of the oil boundary to prevent water cooling intake pollution.",
    image: "https://images.unsplash.com/photo-1518156677180-95a2893f3e9f?auto=format&fit=crop&w=800&q=80",
    verified: { photo: true, gps: true, authority: false, consensus: 65 }
  },
  {
    id: "OS-6231",
    title: "Floating Debris Fields",
    type: "Floating Debris",
    location: "Kavaratti West Channel Lagoon Gateway",
    coords: [10.5667, 72.6333],
    severity: "Low",
    time: "3 hours ago",
    description: "Discarded fishing nets, heavy wooden logs, and plastic containers blocking the outer navigation channels. Propeller entanglement risk is active.",
    waveHeight: "0.6 meters",
    windSpeed: "5 knots (NE)",
    seaCondition: "Calm / Floating Obstacles",
    reporterName: "Sneha Nair",
    reporterRole: "Coastal Volunteer",
    safetyGuide: "Navigate at reduced speeds. Cleanup skiff has been dispatched.",
    image: "https://images.unsplash.com/photo-1618477388954-7852f32655ec?auto=format&fit=crop&w=800&q=80",
    verified: { photo: true, gps: true, authority: true, consensus: 100 }
  }
];

// Seeded Chat Rooms Logs
let chatChannels = {
  watch: [
    { sender: "Joseph Rajesh", role: "Reporter", text: "Heavy wave turbulence observed near Kochi Reef. Stay safe out there.", time: "12:12 PM", isSelf: false },
    { sender: "Amit Joshi", role: "Authority", text: "Port control is hoisting caution flags. Stay inshore if you are on a smaller skiff.", time: "12:15 PM", isSelf: false }
  ],
  fishermen: [
    { sender: "K. Joseph", role: "Volunteer", text: "Trawler lines secured at Kochi jetty. Wave heights looking too rough for evening catch.", time: "11:20 AM", isSelf: false },
    { sender: "Dilshad Shaik", role: "Reporter", text: "Agreed. Holding back departures.", time: "11:22 AM", isSelf: true }
  ],
  divers: [
    { sender: "Capt. Sam", role: "Volunteer", text: "Lagoon water visibility dropped below 2 meters due to heavy sediment churn.", time: "10:05 AM", isSelf: false }
  ],
  safety: [
    { sender: "Emergency Desk", role: "Authority", text: "Standard channel rescue skiffs are currently on high alert. Helplines active: 1554.", time: "09:15 AM", isSelf: false }
  ]
};

// Poll System State
let pollState = {
  question: "What is the current risk level near Kochi Breakwater?",
  votes: { Low: 12, Medium: 32, High: 68 },
  userVoted: false
};

// Notifications alerts
let systemNotifications = [
  { id: "N-1", title: "🔴 Wave Surge alert", text: "High Waves (4.8m) logged at Kochi Reef bounds.", category: "High" },
  { id: "N-2", title: "🟠 Oil Spill reported", text: "Slick detected outer basin anchorage Vizag.", category: "Medium" }
];

// Active tab and page views
let currentViewPage = "splash";
let currentDashboardTab = "home";
let activeChatRoom = "watch";
let selectedAlertItem = hazardsData[0];
let selectedDetailsItem = hazardsData[0];

// Map pointers
let mapDashboard = null;
let mapLarge = null;
let mapPicker = null;
let mapAlertPreview = null;
let mapDetailsMini = null;

let dashboardMarkers = [];
let largeMarkers = [];
let pickerMarker = null;
let alertPreviewMarker = null;

let selectedPickerCoords = [9.9312, 76.2673]; // Initial coordinates
let uploadedMediaUrl = "";

// --------------------------------------------------------------------------
// 2. NAVIGATION ROUTING CONTROLLER
// --------------------------------------------------------------------------
function navigateTo(pageName) {
  currentViewPage = pageName;

  // Toggle outer page screens
  if (pageName === "splash") {
    document.getElementById("page-splash").style.display = "flex";
    document.getElementById("page-login").style.display = "none";
    document.getElementById("dashboard-workspace").style.display = "none";
  } else if (pageName === "login") {
    document.getElementById("page-splash").style.display = "none";
    document.getElementById("page-login").style.display = "flex";
    document.getElementById("dashboard-workspace").style.display = "none";
  } else if (pageName === "dashboard") {
    document.getElementById("page-splash").style.display = "none";
    document.getElementById("page-login").style.display = "none";
    document.getElementById("dashboard-workspace").style.display = "flex";

    // Initialize Dashboard UI components
    initializeDashboardState();
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function switchDashboardTab(tabName) {
  currentDashboardTab = tabName;

  // Toggle active styling of sidebar links
  const sidebarButtons = document.querySelectorAll(".sidebar-nav-item button");
  sidebarButtons.forEach(btn => {
    btn.classList.remove("active");
    if (btn.id === `btn-nav-${tabName}`) {
      btn.classList.add("active");
    }
  });

  // Toggle visible content views
  const contentTabs = document.querySelectorAll(".tab-view-container");
  contentTabs.forEach(tab => {
    tab.style.display = "none";
  });

  const activeTab = document.getElementById(`tab-content-${tabName}`);
  if (activeTab) {
    activeTab.style.display = "block";
  }

  // Update navbar title
  let viewTitleText = "SaaS Console Home";
  if (tabName === "map") viewTitleText = "Interactive Maritime GIS Map";
  else if (tabName === "report") viewTitleText = "Report Hazard Incident Form";
  else if (tabName === "alerts") viewTitleText = "Navigational Alerts Feed";
  else if (tabName === "community") viewTitleText = "Community Opinion & Messages Hub";
  else if (tabName === "details") viewTitleText = "Hazard Incident Telemetry Details";
  else if (tabName === "verification") viewTitleText = "Consensus Verification Terminal";
  else if (tabName === "profile") viewTitleText = "User Profile Configurations";
  else if (tabName === "settings") viewTitleText = "SaaS Platform Settings";

  document.getElementById("topbar-view-title").textContent = viewTitleText;

  // Map viewport invalidation resets
  setTimeout(() => {
    if (tabName === "home") {
      initDashboardMap();
      renderRecentHazardsList();
    } else if (tabName === "map") {
      initLargeMap();
    } else if (tabName === "report") {
      initPickerMap();
      initDragDropZone();
    } else if (tabName === "alerts") {
      renderAlertsList();
      initAlertPreviewMap();
    } else if (tabName === "community") {
      renderPollBars();
      renderChatRoomFeed();
    } else if (tabName === "details") {
      initDetailsMiniMap();
    } else if (tabName === "verification") {
      renderVerificationTimeline();
    }
  }, 100);

  // Close mobile sidebar if open
  document.getElementById("dashboard-sidebar-drawer").classList.remove("active");
}

function scrollToStats() {
  document.getElementById("splash-stats-target").scrollIntoView({ behavior: "smooth" });
}

function toggleMobileSidebar() {
  document.getElementById("dashboard-sidebar-drawer").classList.toggle("active");
}

// --------------------------------------------------------------------------
// 3. AUTHENTICATION & PROFILE INTERACTIVE LOGIC
// --------------------------------------------------------------------------
let currentAuthFormMode = "login";

function toggleAuthTab(mode) {
  currentAuthFormMode = mode;
  const loginTab = document.getElementById("tab-login");
  const signupTab = document.getElementById("tab-signup");
  const submitBtn = document.getElementById("auth-submit-btn");

  loginTab.classList.remove("active");
  signupTab.classList.remove("active");

  if (mode === "login") {
    loginTab.classList.add("active");
    submitBtn.textContent = "Login";
  } else {
    signupTab.classList.add("active");
    submitBtn.textContent = "Sign Up";
  }
}

function handleAuthSubmit(event) {
  event.preventDefault();
  const emailInput = document.getElementById("auth-email").value;
  
  // Set User details based on email
  currentUser.email = emailInput;
  currentUser.name = emailInput.split('@')[0].toUpperCase();
  currentUser.role = emailInput.includes("admin") || emailInput.includes("authority") ? "Authority" : "Reporter";

  navigateTo("dashboard");
}

function simulateSocialAuth(provider) {
  alert(`Initiating secure oauth handshake with ${provider}...`);
  currentUser.email = "social.user@oceanshield.org";
  currentUser.name = "SOCIAL REPORTER";
  currentUser.role = "Reporter";
  navigateTo("dashboard");
}

function handleLogout() {
  navigateTo("splash");
}

function initializeDashboardState() {
  // Update sidebar profile card
  document.getElementById("user-display-name").textContent = currentUser.name;
  
  // Create name initials
  const parts = currentUser.name.split(" ");
  let initials = currentUser.name.slice(0, 2).toUpperCase();
  if (parts.length > 1) {
    initials = (parts[0][0] + parts[1][0]).toUpperCase();
  }
  document.getElementById("user-avatar-text").textContent = initials;

  const roleBadge = document.getElementById("user-role-badge");
  roleBadge.textContent = currentUser.role;
  roleBadge.className = currentUser.role === "Authority" ? "risk-badge risk-high py-0 px-2 mt-1" : "risk-badge risk-low py-0 px-2 mt-1";

  // Pre-fill profile fields
  document.getElementById("profile-name-input").value = currentUser.name;
  document.getElementById("profile-role-input").value = currentUser.role;

  // Render initial feeds
  renderNotificationsList();
  switchDashboardTab("home");
}

function updateProfileClearanceRole() {
  const selectedRole = document.getElementById("profile-role-input").value;
  currentUser.role = selectedRole;
  initializeDashboardState();
}

function saveProfileDetails() {
  currentUser.name = document.getElementById("profile-name-input").value;
  initializeDashboardState();
  alert("Profile modifications saved successfully!");
}

// --------------------------------------------------------------------------
// 4. LEAFLET MAP INITIALIZATION & FILTERING
// --------------------------------------------------------------------------
const darkMapTilesUrl = "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png";
const darkMapAttribution = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>';

// Map 1: Dashboard Map
function initDashboardMap() {
  if (mapDashboard) {
    mapDashboard.invalidateSize();
    return;
  }

  mapDashboard = L.map("map-dashboard", {
    zoomControl: false,
    attributionControl: false
  }).setView([12.5, 78.0], 5);

  L.tileLayer(darkMapTilesUrl, { attribution: darkMapAttribution }).addTo(mapDashboard);
  renderDashboardMarkers();
}

function renderDashboardMarkers() {
  // Clear old markers
  dashboardMarkers.forEach(m => mapDashboard.removeLayer(m));
  dashboardMarkers = [];

  hazardsData.forEach(hazard => {
    let color = "#ef4444"; // High
    if (hazard.severity === "Medium") color = "#f59e0b";
    if (hazard.severity === "Low") color = "#00d2ff";

    const pulseIcon = L.divIcon({
      className: "custom-map-marker",
      html: `<div style="background: ${color}; width: 14px; height: 14px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 10px ${color}; animation: pulseGlow 1.5s infinite;"></div>`,
      iconSize: [14, 14]
    });

    const marker = L.marker(hazard.coords, { icon: pulseIcon }).addTo(mapDashboard);
    marker.bindPopup(`
      <div style="color:#fff; font-family:'Outfit', sans-serif;">
        <h5 style="margin-bottom:2px; font-weight:700;">${hazard.title}</h5>
        <p style="margin-bottom:6px; color:#7e8fad; font-size:0.8rem;"><i class="fa-solid fa-location-dot me-1"></i>${hazard.location}</p>
        <span class="risk-badge risk-${hazard.severity.toLowerCase()}">${hazard.severity} Risk</span>
        <button onclick="inspectHazardDetails('${hazard.id}')" style="margin-top:10px; display:block; width:100%; font-size:0.75rem;" class="btn btn-premium-gradient py-1">View Details</button>
      </div>
    `);

    dashboardMarkers.push(marker);
  });
}

// Map 2: Large Map
function initLargeMap() {
  if (mapLarge) {
    mapLarge.invalidateSize();
    return;
  }

  mapLarge = L.map("map-large").setView([12.5, 78.0], 5);
  L.tileLayer(darkMapTilesUrl, { attribution: darkMapAttribution }).addTo(mapLarge);
  renderLargeMapMarkers("all");
}

function renderLargeMapMarkers(categoryFilter) {
  largeMarkers.forEach(m => mapLarge.removeLayer(m));
  largeMarkers = [];

  hazardsData.forEach(hazard => {
    if (categoryFilter !== "all" && hazard.type.toLowerCase().replace(" ", "") !== categoryFilter.toLowerCase().replace(" ", "")) {
      return;
    }

    let color = "#ef4444";
    if (hazard.severity === "Medium") color = "#f59e0b";
    if (hazard.severity === "Low") color = "#00d2ff";

    const pulseIcon = L.divIcon({
      className: "custom-map-marker",
      html: `<div style="background: ${color}; width: 16px; height: 16px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 10px ${color}; animation: pulseGlow 1.5s infinite;"></div>`,
      iconSize: [16, 16]
    });

    const marker = L.marker(hazard.coords, { icon: pulseIcon }).addTo(mapLarge);
    marker.bindPopup(`
      <div style="color:#fff; font-family:'Outfit', sans-serif;">
        <h5 style="margin-bottom:2px; font-weight:700;">${hazard.title}</h5>
        <p style="margin-bottom:6px; color:#7e8fad; font-size:0.8rem;"><i class="fa-solid fa-location-dot me-1"></i>${hazard.location}</p>
        <span class="risk-badge risk-${hazard.severity.toLowerCase()}">${hazard.severity} Risk</span>
        <button onclick="inspectHazardDetails('${hazard.id}')" style="margin-top:10px; display:block; width:100%; font-size:0.75rem;" class="btn btn-premium-gradient py-1">View Details</button>
      </div>
    `);

    largeMarkers.push(marker);
  });
}

function applyMapCategoryFilters() {
  const selectedCat = document.getElementById("map-filter-dropdown").value;
  renderLargeMapMarkers(selectedCat);
}

// Map 3: Report Picker Map
function initPickerMap() {
  if (mapPicker) {
    mapPicker.invalidateSize();
    return;
  }

  mapPicker = L.map("map-picker").setView(selectedPickerCoords, 9);
  L.tileLayer(darkMapTilesUrl, { attribution: darkMapAttribution }).addTo(mapPicker);

  pickerMarker = L.marker(selectedPickerCoords, { draggable: true }).addTo(mapPicker);
  updatePickerInputCoords(selectedPickerCoords[0], selectedPickerCoords[1]);

  pickerMarker.on("dragend", function (e) {
    const latlng = pickerMarker.getLatLng();
    updatePickerInputCoords(latlng.lat, latlng.lng);
  });

  mapPicker.on("click", function (e) {
    pickerMarker.setLatLng(e.latlng);
    updatePickerInputCoords(e.latlng.lat, e.latlng.lng);
  });
}

function updatePickerInputCoords(lat, lng) {
  selectedPickerCoords = [lat, lng];
  document.getElementById("report-lat-val").value = lat.toFixed(4);
  document.getElementById("report-lng-val").value = lng.toFixed(4);
}

// Map 4: Alert Preview Map
function initAlertPreviewMap() {
  if (mapAlertPreview) {
    mapAlertPreview.invalidateSize();
    return;
  }

  mapAlertPreview = L.map("map-alert-preview", {
    zoomControl: false,
    attributionControl: false
  }).setView(selectedAlertItem.coords, 9);

  L.tileLayer(darkMapTilesUrl, { attribution: darkMapAttribution }).addTo(mapAlertPreview);
  alertPreviewMarker = L.marker(selectedAlertItem.coords).addTo(mapAlertPreview);
}

function updateAlertPreviewMap(coords) {
  if (!mapAlertPreview) return;
  mapAlertPreview.setView(coords, 9);
  if (alertPreviewMarker) {
    alertPreviewMarker.setLatLng(coords);
  } else {
    alertPreviewMarker = L.marker(coords).addTo(mapAlertPreview);
  }
}

// Map 5: Details Mini Map
function initDetailsMiniMap() {
  if (mapDetailsMini) {
    mapDetailsMini.setView(selectedDetailsItem.coords, 10);
    // Re-add marker
    mapDetailsMini.eachLayer(layer => {
      if (layer instanceof L.Marker) mapDetailsMini.removeLayer(layer);
    });
    L.marker(selectedDetailsItem.coords).addTo(mapDetailsMini);
    mapDetailsMini.invalidateSize();
    return;
  }

  mapDetailsMini = L.map("map-details-mini", {
    zoomControl: false,
    attributionControl: false
  }).setView(selectedDetailsItem.coords, 10);

  L.tileLayer(darkMapTilesUrl, { attribution: darkMapAttribution }).addTo(mapDetailsMini);
  L.marker(selectedDetailsItem.coords).addTo(mapDetailsMini);
}

// --------------------------------------------------------------------------
// 5. RENDER FEEDS (DASHBOARD LIST, ALERTS HUB, DETAILS PAGE)
// --------------------------------------------------------------------------
function renderRecentHazardsList() {
  const container = document.getElementById("recent-hazards-panel-target");
  if (!container) return;

  container.innerHTML = "";

  hazardsData.slice(0, 3).forEach(hazard => {
    const card = document.createElement("div");
    card.className = "glass-panel hazard-compact-card glass-panel-hover";
    card.innerHTML = `
      <img src="${hazard.image}" alt="${hazard.title}" class="hazard-compact-img">
      <div class="hazard-compact-details">
        <div>
          <div class="hazard-compact-title text-white">${hazard.title}</div>
          <div class="hazard-compact-loc"><i class="fa-solid fa-location-dot me-1"></i>${hazard.location}</div>
        </div>
        <div class="hazard-compact-footer">
          <span class="risk-badge risk-${hazard.severity.toLowerCase()}">${hazard.severity} Risk</span>
          <button class="btn btn-premium-outline py-0 px-2 btn-sm" onclick="inspectHazardDetails('${hazard.id}')" style="font-size:0.75rem;">View Details</button>
        </div>
      </div>
    `;
    container.appendChild(card);
  });
}

function renderAlertsList() {
  const container = document.getElementById("alerts-list-target");
  if (!container) return;

  const riskFilter = document.getElementById("alerts-filter-risk").value;
  container.innerHTML = "";

  hazardsData.forEach(hazard => {
    if (riskFilter !== "all" && hazard.severity !== riskFilter) return;

    let iconClass = "fa-water";
    if (hazard.type === "Oil Spill") iconClass = "fa-droplet";
    if (hazard.type === "Floating Debris") iconClass = "fa-box-open";

    const alertCard = document.createElement("div");
    alertCard.className = `glass-panel alert-card-item glass-panel-hover ${hazard.severity.toLowerCase()} ${selectedAlertItem.id === hazard.id ? 'pulse-active-glow' : ''}`;
    alertCard.style.cursor = "pointer";
    alertCard.onclick = () => selectAlertPreview(hazard.id);
    
    alertCard.innerHTML = `
      <div class="alert-card-icon">
        <i class="fa-solid ${iconClass}"></i>
      </div>
      <div class="flex-grow-1">
        <div class="d-flex justify-content-between align-items-start">
          <h5 class="text-white h6 mb-1 font-weight-bold">${hazard.title}</h5>
          <span class="text-muted small">${hazard.time}</span>
        </div>
        <p class="text-muted small mb-2"><i class="fa-solid fa-location-dot me-1"></i>${hazard.location}</p>
        <span class="risk-badge risk-${hazard.severity.toLowerCase()}">${hazard.severity} Risk</span>
      </div>
    `;
    container.appendChild(alertCard);
  });

  renderQuickAlertPreviewInfo();
}

function selectAlertPreview(hazardId) {
  const match = hazardsData.find(h => h.id === hazardId);
  if (match) {
    selectedAlertItem = match;
    renderAlertsList();
    updateAlertPreviewMap(match.coords);
  }
}

function renderQuickAlertPreviewInfo() {
  const box = document.getElementById("alert-quick-preview-info-box");
  if (!box) return;

  box.innerHTML = `
    <h5 class="text-white font-weight-bold mb-2">${selectedAlertItem.title}</h5>
    <p class="text-muted small mb-3">${selectedAlertItem.description}</p>
    <div class="d-flex justify-content-between align-items-center mb-3">
      <span class="text-white-50 small">Consensus validated:</span>
      <span class="text-emerald font-weight-bold small"><i class="fa-solid fa-shield-check me-1"></i>${selectedAlertItem.verified.consensus}% Match</span>
    </div>
    <div class="row g-2 mb-3">
      <div class="col-6">
        <button class="btn btn-premium-gradient btn-sm w-100" onclick="inspectHazardDetails('${selectedAlertItem.id}')">Inspect Incident</button>
      </div>
      <div class="col-6">
        <button class="btn btn-premium-outline btn-sm w-100" onclick="triggerVerificationView('${selectedAlertItem.id}')">Verification Hub</button>
      </div>
    </div>
  `;
}

function inspectHazardDetails(hazardId) {
  const match = hazardsData.find(h => h.id === hazardId);
  if (match) {
    selectedDetailsItem = match;
    switchDashboardTab("details");
    renderDetailsPageContent();
  }
}

function renderDetailsPageContent() {
  const target = document.getElementById("details-view-target");
  if (!target) return;

  target.innerHTML = `
    <!-- Left details box -->
    <div class="glass-panel detail-hero-card">
      <div class="detail-image-box">
        <div class="detail-badge-overlay">
          <span class="risk-badge risk-${selectedDetailsItem.severity.toLowerCase()}">${selectedDetailsItem.severity} Risk</span>
        </div>
        <img src="${selectedDetailsItem.image}" class="detail-large-img" alt="Hazard telemetry visual">
      </div>

      <div class="detail-body-pad">
        <h3 class="text-white font-weight-bold mb-1">${selectedDetailsItem.title}</h3>
        <p class="text-muted small"><i class="fa-solid fa-location-dot me-1"></i>${selectedDetailsItem.location}</p>
        
        <p class="text-light small mt-3">${selectedDetailsItem.description}</p>

        <!-- Technical specifications metrics -->
        <div class="detail-grid-specs">
          <div class="spec-tile-box">
            <span class="spec-tile-label"><i class="fa-solid fa-water text-cyan me-1"></i>Wave Height</span>
            <span class="spec-tile-val">${selectedDetailsItem.waveHeight}</span>
          </div>
          <div class="spec-tile-box">
            <span class="spec-tile-label"><i class="fa-solid fa-wind text-cyan me-1"></i>Wind Speed</span>
            <span class="spec-tile-val">${selectedDetailsItem.windSpeed}</span>
          </div>
          <div class="spec-tile-box">
            <span class="spec-tile-label"><i class="fa-solid fa-compass text-cyan me-1"></i>Sea State</span>
            <span class="spec-tile-val">${selectedDetailsItem.seaCondition}</span>
          </div>
        </div>

        <div class="glass-panel p-3 bg-danger-subtle border-danger-subtle" style="background: rgba(239, 68, 68, 0.05);">
          <h5 class="h6 text-danger font-weight-bold mb-2"><i class="fa-solid fa-circle-exclamation me-1"></i>Safety Advisory Instructions</h5>
          <p class="text-white-50 small mb-0">${selectedDetailsItem.safetyGuide}</p>
        </div>

        <div class="d-flex gap-3 mt-4">
          <button class="btn btn-premium-gradient flex-grow-1" onclick="alert('Marked as SAFE. Responders informed.')"><i class="fa-solid fa-shield-check me-2"></i>I'm Safe</button>
          <button class="btn btn-premium-outline" onclick="alert('Update logged. Review pending.')"><i class="fa-solid fa-pen-to-square me-2"></i>Report Update</button>
          <button class="btn btn-premium-outline" onclick="alert('Share link copied to clipboard.')"><i class="fa-solid fa-share-nodes"></i></button>
        </div>
      </div>
    </div>

    <!-- Right side telemetry maps and profiles -->
    <div class="detail-sidebar-col">
      <div class="glass-panel p-3">
        <h4 class="h6 text-white font-weight-bold mb-2"><i class="fa-solid fa-location-crosshairs text-cyan me-1"></i>Exact GIS Coordinates</h4>
        <div class="text-muted small mb-2">Latitude: ${selectedDetailsItem.coords[0].toFixed(4)} | Longitude: ${selectedDetailsItem.coords[1].toFixed(4)}</div>
        <div class="details-mini-map-box">
          <div id="map-details-mini" class="leaflet-map-element"></div>
        </div>
      </div>

      <div class="glass-panel reporter-info-widget">
        <div class="reporter-avatar">
          <i class="fa-solid fa-user-shield"></i>
        </div>
        <div>
          <span class="text-muted small d-block">Report Filed By:</span>
          <strong class="text-white d-block">${selectedDetailsItem.reporterName}</strong>
          <span class="risk-badge risk-low py-0 px-2 mt-1" style="font-size: 0.65rem;">${selectedDetailsItem.reporterRole}</span>
        </div>
      </div>
    </div>
  `;

  setTimeout(initDetailsMiniMap, 100);
}

// --------------------------------------------------------------------------
// 6. COMMUNITY HUB (POLLS & MESSENGER LOGIC)
// --------------------------------------------------------------------------
function renderPollBars() {
  const low = pollState.votes.Low;
  const medium = pollState.votes.Medium;
  const high = pollState.votes.High;
  const total = low + medium + high;

  const pctLow = total ? Math.round((low / total) * 100) : 0;
  const pctMedium = total ? Math.round((medium / total) * 100) : 0;
  const pctHigh = total ? Math.round((high / total) * 100) : 0;

  document.getElementById("lbl-poll-low").textContent = `${pctLow}% (${low} votes)`;
  document.getElementById("lbl-poll-medium").textContent = `${pctMedium}% (${medium} votes)`;
  document.getElementById("lbl-poll-high").textContent = `${pctHigh}% (${high} votes)`;

  document.getElementById("bar-poll-low").style.width = `${pctLow}%`;
  document.getElementById("bar-poll-medium").style.width = `${pctMedium}%`;
  document.getElementById("bar-poll-high").style.width = `${pctHigh}%`;

  document.getElementById("poll-votes-total").textContent = total;

  const voteBtn = document.getElementById("btn-results-poll");
  if (pollState.userVoted) {
    voteBtn.disabled = true;
    voteBtn.innerHTML = '<i class="fa-solid fa-check me-2"></i>Opinion Logged';
  } else {
    voteBtn.disabled = false;
    voteBtn.innerHTML = '<i class="fa-solid fa-square-poll-horizontal me-2"></i>Vote High Risk';
  }
}

function castPollOpinion() {
  if (pollState.userVoted) return;

  pollState.votes.High++;
  pollState.userVoted = true;
  renderPollBars();
  alert("Thank you. Your risk level vote has been logged into the community database.");
}

function selectChatRoom(roomKey) {
  activeChatRoom = roomKey;

  const tabs = ["watch", "fishermen", "divers", "safety"];
  tabs.forEach(t => {
    document.getElementById(`btn-room-${t}`).classList.remove("active");
  });
  document.getElementById(`btn-room-${roomKey}`).classList.add("active");

  let roomTitle = "Coastal Watch Group Feed";
  if (roomKey === "fishermen") roomTitle = "Fishermen Operations Channel";
  else if (roomKey === "divers") roomTitle = "Divers Communication Channel";
  else if (roomKey === "safety") roomTitle = "Beach Rescue Safety Channel";

  document.getElementById("chat-header-title-target").textContent = roomTitle;
  renderChatRoomFeed();
}

function renderChatRoomFeed() {
  const container = document.getElementById("chat-messages-scroll-target");
  if (!container) return;

  container.innerHTML = "";

  const feed = chatChannels[activeChatRoom] || [];
  feed.forEach(msg => {
    const isSelf = msg.isSelf;
    const row = document.createElement("div");
    row.className = `chat-bubble-row ${isSelf ? 'sent' : 'received'}`;
    row.innerHTML = `
      <div class="chat-bubble-meta">
        <strong>${msg.sender} (${msg.role})</strong>
        <span>${msg.time}</span>
      </div>
      <div class="chat-bubble-text">${msg.text}</div>
    `;
    container.appendChild(row);
  });

  // Autoscroll
  container.scrollTop = container.scrollHeight;
}

function handleChatInputKey(event) {
  if (event.key === "Enter") {
    sendChatMessage();
  }
}

function sendChatMessage() {
  const input = document.getElementById("chat-type-input");
  const val = input.value.trim();
  if (!val) return;

  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const msg = {
    sender: currentUser.name,
    role: currentUser.role,
    text: val,
    time: timeStr,
    isSelf: true
  };

  chatChannels[activeChatRoom].push(msg);
  renderChatRoomFeed();
  input.value = "";

  // Mock reply trigger
  setTimeout(triggerSimulatedChatReply, 1500);
}

function triggerSimulatedChatReply() {
  const replies = [
    "Roger that. Standing by at the harbor docks.",
    "Updating our GIS map overlay parameters.",
    "Swell heights check confirmed. Trawlers anchored.",
    "Alert received in southern beach post."
  ];

  const randomReply = replies[Math.floor(Math.random() * replies.length)];
  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const replyMsg = {
    sender: "Officer Amit",
    role: "Volunteer",
    text: randomReply,
    time: timeStr,
    isSelf: false
  };

  chatChannels[activeChatRoom].push(replyMsg);
  renderChatRoomFeed();
}

function insertChatEmoji() {
  const input = document.getElementById("chat-type-input");
  input.value += " 🌊🚨";
  input.focus();
}

// --------------------------------------------------------------------------
// 7. REPORT INCIDENT FORM & DRAG & DROP MEDIA UPLOAD
// --------------------------------------------------------------------------
function initDragDropZone() {
  const zone = document.getElementById("upload-drag-zone");
  const fileInput = document.getElementById("upload-file-input");

  if (!zone) return;

  zone.onclick = () => fileInput.click();

  zone.ondragover = zone.ondragenter = (e) => {
    e.preventDefault();
    zone.style.borderColor = "var(--accent-cyan)";
    zone.style.background = "rgba(0, 210, 255, 0.05)";
  };

  zone.ondragleave = () => {
    zone.style.borderColor = "rgba(255, 255, 255, 0.15)";
    zone.style.background = "rgba(255, 255, 255, 0.01)";
  };

  zone.ondrop = (e) => {
    e.preventDefault();
    zone.style.borderColor = "rgba(255, 255, 255, 0.15)";
    zone.style.background = "rgba(255, 255, 255, 0.01)";

    if (e.dataTransfer.files.length) {
      processSelectedReportMedia(e.dataTransfer.files[0]);
    }
  };
}

function handleFileUploadSelect(event) {
  if (event.target.files.length) {
    processSelectedReportMedia(event.target.files[0]);
  }
}

function processSelectedReportMedia(file) {
  const preview = document.getElementById("upload-preview-layer");
  const img = document.getElementById("upload-preview-image");

  uploadedMediaUrl = URL.createObjectURL(file);
  img.src = uploadedMediaUrl;
  preview.style.display = "flex";
}

function clearUploadFilePreview(event) {
  event.stopPropagation();
  uploadedMediaUrl = "";
  document.getElementById("upload-file-input").value = "";
  document.getElementById("upload-preview-layer").style.display = "none";
}

function performLocationTextSearch() {
  const val = document.getElementById("report-search-input").value.toLowerCase();
  
  // Coordinates mapping database
  const matches = {
    kochi: [9.9312, 76.2673],
    visakhapatnam: [17.6868, 83.2185],
    vizag: [17.6868, 83.2185],
    kavaratti: [10.5667, 72.6333],
    lakshadweep: [10.5667, 72.6333]
  };

  let found = false;
  for (let key in matches) {
    if (val.includes(key)) {
      const coords = matches[key];
      selectedPickerCoords = coords;
      if (mapPicker && pickerMarker) {
        mapPicker.setView(coords, 10);
        pickerMarker.setLatLng(coords);
        updatePickerInputCoords(coords[0], coords[1]);
      }
      found = true;
      break;
    }
  }

  if (!found) {
    alert("Location coordinates not found. Please click or drag the map pin manually.");
  }
}

function submitHazardReport(event) {
  event.preventDefault();

  const type = document.getElementById("report-hazard-type").value;
  const severity = document.getElementById("report-risk-level").value;
  const desc = document.getElementById("report-description").value;
  const lat = parseFloat(document.getElementById("report-lat-val").value);
  const lng = parseFloat(document.getElementById("report-lng-val").value);

  if (isNaN(lat) || isNaN(lng)) {
    alert("Please select coordinates on the map before submitting.");
    return;
  }

  // Create unique OS hazard ID
  const randID = `OS-${Math.floor(1000 + Math.random() * 9000)}`;

  const newReport = {
    id: randID,
    title: `${type} reported`,
    type: type,
    location: `${lat.toFixed(3)}N, ${lng.toFixed(3)}E Region`,
    coords: [lat, lng],
    severity: severity,
    time: "Just now",
    description: desc,
    waveHeight: "2.4 meters",
    windSpeed: "15 knots",
    seaCondition: "Moderate Swell Action",
    reporterName: currentUser.name,
    reporterRole: currentUser.role,
    safetyGuide: "Vessels within 1 nautical mile of the coordinate bounds must navigate with extreme caution.",
    image: uploadedMediaUrl || "https://images.unsplash.com/photo-1505118380757-91f5f5632de0?auto=format&fit=crop&w=800&q=80",
    verified: { photo: !!uploadedMediaUrl, gps: true, authority: false, consensus: 60 }
  };

  // Add to local hazards array
  hazardsData.unshift(newReport);

  // Trigger system notification
  const notif = {
    id: `N-${Math.floor(Math.random()*100)}`,
    title: `${severity === 'High' ? '🔴' : '🟠'} ${type} reported`,
    text: `Consensus verification pending near coordinates: ${lat.toFixed(3)}N, ${lng.toFixed(3)}E.`,
    category: severity
  };
  systemNotifications.unshift(notif);

  // Re-fill widgets
  document.getElementById("splash-active-alerts-val").textContent = hazardsData.length;
  document.getElementById("card-active-hazards").textContent = hazardsData.length;
  document.getElementById("card-reports-today").textContent = parseInt(document.getElementById("card-reports-today").textContent) + 1;

  renderNotificationsList();
  resetReportIncidentForm();

  alert(`Incident successfully registered as ${randID}. Directing to verification portal...`);
  triggerVerificationView(randID);
}

function resetReportIncidentForm() {
  document.getElementById("report-incident-form").reset();
  uploadedMediaUrl = "";
  document.getElementById("upload-file-input").value = "";
  document.getElementById("upload-preview-layer").style.display = "none";
}

// --------------------------------------------------------------------------
// 8. VERIFICATION SYSTEM WORKFLOW
// --------------------------------------------------------------------------
let verificationTargetItem = hazardsData[0];

function triggerVerificationView(hazardId) {
  const match = hazardsData.find(h => h.id === hazardId);
  if (match) {
    verificationTargetItem = match;
    switchDashboardTab("verification");
  }
}

function renderVerificationTimeline() {
  const item = verificationTargetItem;

  // Set ID and Coordinates fields
  document.getElementById("verif-ref-id").textContent = item.id;
  document.getElementById("verif-title").textContent = item.title;
  document.getElementById("verif-coords").textContent = `${item.coords[0].toFixed(3)}N, ${item.coords[1].toFixed(3)}E`;

  // Update status card seals and progress fills
  const progressFill = document.getElementById("verification-progress-fill");
  const progressLbl = document.getElementById("verification-progress-status-label");
  const sealCard = document.getElementById("card-verified-seal");

  progressFill.style.width = `${item.verified.consensus}%`;
  progressLbl.textContent = `Validation score: ${item.verified.consensus}% (${item.verified.consensus === 100 ? 'High' : 'Moderate'} Consensus)`;

  // Update checkpoints active states
  const gpsCheck = document.getElementById("chk-step-gps");
  const photoCheck = document.getElementById("chk-step-photo");
  const authCheck = document.getElementById("chk-step-auth");

  if (item.verified.gps) gpsCheck.className = "timeline-check-icon active";
  else gpsCheck.className = "timeline-check-icon pending";

  if (item.verified.photo) photoCheck.className = "timeline-check-icon active";
  else photoCheck.className = "timeline-check-icon pending";

  if (item.verified.authority) authCheck.className = "timeline-check-icon active";
  else authCheck.className = "timeline-check-icon pending";

  // Override admin button display visibility
  const adminBtn = document.getElementById("btn-admin-verify");
  if (currentUser.role === "Authority") {
    adminBtn.style.display = "block";
    adminBtn.disabled = item.verified.consensus === 100;
  } else {
    adminBtn.style.display = "none";
  }

  // Update large green seal card classes
  if (item.verified.consensus === 100) {
    sealCard.className = "verified-big-green-card";
    sealCard.innerHTML = `
      <div class="verified-seal-circle">
        <i class="fa-solid fa-circle-check"></i>
      </div>
      <h3 class="h4 text-white font-weight-bold mb-0">100% VERIFIED</h3>
      <p class="text-white-50 small mb-0 text-center">Verified by GPS coordinates, computer vision analysis, and coastal authority consent.</p>
    `;
  } else {
    sealCard.className = "verified-big-green-card border-warning-subtle";
    sealCard.style.background = "linear-gradient(135deg, rgba(245, 158, 11, 0.2) 0%, rgba(4, 9, 20, 0.4) 100%)";
    sealCard.style.border = "1px solid rgba(245,158,11,0.3)";
    sealCard.innerHTML = `
      <div class="verified-seal-circle" style="color: #f59e0b; border-color: #f59e0b; box-shadow: 0 0 15px rgba(245,158,11,0.3);">
        <i class="fa-solid fa-clock-rotate-left"></i>
      </div>
      <h3 class="h4 text-white font-weight-bold mb-0">PENDING AUDIT</h3>
      <p class="text-white-50 small mb-0 text-center">Vessel photo validation completed. Waiting for national commander clearance stamp.</p>
    `;
  }
}

function adminOverrideVerification() {
  if (currentUser.role !== "Authority") return;

  verificationTargetItem.verified.authority = true;
  verificationTargetItem.verified.consensus = 100;

  // Recalculate verified numbers count card
  let verifiedCount = 0;
  hazardsData.forEach(h => {
    if (h.verified.consensus === 100) verifiedCount++;
  });
  document.getElementById("card-verified-reports").textContent = verifiedCount;

  renderVerificationTimeline();
  alert("Spam filter bypass override active. Incident classified 100% Verified. Warning broadcast dispatched to region.");
}

// --------------------------------------------------------------------------
// 9. SYSTEM NOTIFICATION BELL & SIMULATORS
// --------------------------------------------------------------------------
function toggleNotificationDropdown() {
  document.getElementById("bell-dropdown-box").classList.toggle("active");
}

function renderNotificationsList() {
  const list = document.getElementById("bell-notif-list-target");
  const badge = document.getElementById("bell-badge");
  if (!list) return;

  list.innerHTML = "";

  if (systemNotifications.length === 0) {
    list.innerHTML = '<div class="text-muted text-center py-3 small">No unread notifications</div>';
    badge.style.display = "none";
    return;
  }

  badge.style.display = "block";
  systemNotifications.forEach(notif => {
    const item = document.createElement("div");
    item.className = "bell-dropdown-item";
    item.innerHTML = `
      <strong class="text-white font-weight-bold block" style="font-size:0.8rem;">${notif.title}</strong>
      <p class="text-muted small mb-0 mt-1" style="font-size:0.7rem; line-height:1.3;">${notif.text}</p>
    `;
    list.appendChild(item);
  });
}

function clearNotifLogs() {
  systemNotifications = [];
  renderNotificationsList();
}

// Simulated real-time alerts dispatcher feed
function startRealtimeIncidentSimulator() {
  setInterval(() => {
    const locations = [
      { name: "Odisha Coastline Bay of Bengal", coords: [19.8, 85.8] },
      { name: "Kanyakumari Southern Channels", coords: [8.08, 77.5] }
    ];

    const loc = locations[Math.floor(Math.random() * locations.length)];
    const types = ["High Waves", "Oil Spill", "Floating Debris"];
    const type = types[Math.floor(Math.random() * types.length)];
    const randID = `OS-${Math.floor(1000 + Math.random() * 9000)}`;

    const hazardObj = {
      id: randID,
      title: `${type} detected`,
      type: type,
      location: loc.name,
      coords: loc.coords,
      severity: type === "High Waves" ? "High" : "Medium",
      time: "Just now",
      description: `Meteorological telemetry triggers consensus flags indicating ${type} accumulation trends near shores. Navigation warning active.`,
      waveHeight: type === "High Waves" ? "3.6 meters" : "0.5 meters",
      windSpeed: "18 knots",
      seaCondition: "Rough Churn",
      reporterName: "AI Satellite scan",
      reporterRole: "Authority Desk",
      safetyGuide: "Vessels transit parameters strictly limited near coordinate points.",
      image: "https://images.unsplash.com/photo-1505118380757-91f5f5632de0?auto=format&fit=crop&w=800&q=80",
      verified: { photo: false, gps: true, authority: false, consensus: 50 }
    };

    // Add to databases
    hazardsData.unshift(hazardObj);
    
    const notifObj = {
      id: `N-${Math.floor(Math.random()*100)}`,
      title: `🚨 Live Alert: ${type}`,
      text: `Coordinates reported near ${loc.name}. Audit review pending.`,
      category: hazardObj.severity
    };
    systemNotifications.unshift(notifObj);

    // Flash bell notification animation
    const bellBtn = document.querySelector(".notification-bell-btn");
    if (bellBtn) {
      bellBtn.style.animation = "pulseGlow 0.5s infinite";
      setTimeout(() => { bellBtn.style.animation = "none"; }, 2000);
    }

    // Refresh active tab views
    renderNotificationsList();
    if (currentDashboardTab === "home") {
      renderRecentHazardsList();
      if (mapDashboard) renderDashboardMarkers();
    } else if (currentDashboardTab === "alerts") {
      renderAlertsList();
    } else if (currentDashboardTab === "map") {
      if (mapLarge) renderLargeMapMarkers(document.getElementById("map-filter-dropdown").value);
    }

    document.getElementById("splash-active-alerts-val").textContent = hazardsData.length;
    document.getElementById("card-active-hazards").textContent = hazardsData.length;
  }, 45000); // 45 seconds interval
}

// Close notifications dropdown clicking outside
window.addEventListener("click", function (e) {
  const bellBox = document.getElementById("bell-dropdown-box");
  const bellBtn = document.querySelector(".notification-bell-btn");
  if (bellBox && !bellBox.contains(e.target) && bellBtn && !bellBtn.contains(e.target)) {
    bellBox.classList.remove("active");
  }
});

// Initialize on window mount load
window.onload = function () {
  navigateTo("splash");
  startRealtimeIncidentSimulator();
};
