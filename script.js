// ================= MAP INIT =================
const map = L.map("map").setView([20.5937, 78.9629], 5);

// ================= BASE MAPS =================
const normalMap = L.tileLayer(
  "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
  {
    attribution: "© OpenStreetMap contributors",
    maxZoom: 19
  }
);

const satelliteMap = L.tileLayer(
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
  {
    attribution: "Tiles © Esri",
    maxZoom: 19
  }
);

// Default layer
normalMap.addTo(map);

// Layer toggle (SATELLITE PRESENT)
L.control.layers(
  {
    "Map View": normalMap,
    "Satellite View": satelliteMap
  },
  null,
  { position: "topleft" }
).addTo(map);

// ================= SAFE REVERSE GEOCODING =================
async function reverseGeocode(lat, lng) {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
    );
    return await res.json();
  } catch {
    return {};
  }
}

// ================= CLIMATE DATA (INDIAN STATES) =================
const climateData = {
  "Andhra Pradesh": { temp:"+1.2°C", causes:["Thermal power plants","Urban traffic"], solutions:["Solar energy","Public transport"] },
  "Arunachal Pradesh": { temp:"+0.9°C", causes:["Deforestation"], solutions:["Forest conservation"] },
  "Assam": { temp:"+1.1°C", causes:["Floodplain urbanization","Biomass burning"], solutions:["Wetland protection"] },
  "Bihar": { temp:"+1.3°C", causes:["Population pressure","Crop burning"], solutions:["Clean cooking fuel"] },
  "Chhattisgarh": { temp:"+1.2°C", causes:["Mining","Coal plants"], solutions:["Mine reclamation"] },
  "Goa": { temp:"+1.0°C", causes:["Tourism","Coastal construction"], solutions:["Eco-tourism"] },
  "Gujarat": { temp:"+1.4°C", causes:["Industrial emissions"], solutions:["Green industries"] },
  "Haryana": { temp:"+1.3°C", causes:["Vehicular emissions","Stubble burning"], solutions:["EV adoption"] },
  "Himachal Pradesh": { temp:"+1.0°C", causes:["Tourism traffic"], solutions:["Sustainable tourism"] },
  "Jharkhand": { temp:"+1.2°C", causes:["Mining","Thermal plants"], solutions:["Clean energy"] },
  "Karnataka": { temp:"+1.3°C", causes:["Urban expansion"], solutions:["Solar rooftops"] },
  "Kerala": { temp:"+1.1°C", causes:["Deforestation","Tourism"], solutions:["Eco-tourism"] },
  "Madhya Pradesh": { temp:"+1.3°C", causes:["Deforestation"], solutions:["Green belts"] },
  "Maharashtra": { temp:"+1.4°C", causes:["Industrial emissions","Traffic"], solutions:["Electric vehicles"] },
  "Odisha": { temp:"+1.2°C", causes:["Industrial zones"], solutions:["Renewable energy"] },
  "Punjab": { temp:"+1.4°C", causes:["Stubble burning"], solutions:["Residue management"] },
  "Rajasthan": { temp:"+1.5°C", causes:["Desertification"], solutions:["Solar farms"] },
  "Tamil Nadu": { temp:"+1.3°C", causes:["Vehicle usage","Coal power"], solutions:["Public transport"] },
  "Telangana": { temp:"+1.3°C", causes:["Urban heat islands"], solutions:["Green roofs"] },
  "Uttar Pradesh": { temp:"+1.2°C", causes:["Population pressure","Agricultural burning"], solutions:["Clean fuel","Sustainable farming"] },
  "West Bengal": { temp:"+1.2°C", causes:["Urban density"], solutions:["Public transport"] }
};

// ================= INDIA STATES =================
let indiaStatesLayer;
let selectedStateLayer = null;

fetch("https://raw.githubusercontent.com/geohacker/india/master/state/india_state.geojson")
  .then(res => res.json())
  .then(data => {
    indiaStatesLayer = L.geoJSON(data, {
      style: {
        color: "#2563eb",
        weight: 1,
        fillOpacity: 0.2,
        fillColor: "#60a5fa"
      }
    }).addTo(map);
  });

// ================= CLICK HANDLER =================
map.on("click", async (e) => {
  const { lat, lng } = e.latlng;
  const geoData = await reverseGeocode(lat, lng);
  const address = geoData.address || {};

  const country = address.country || "Unknown country";
  const city =
    address.city ||
    address.town ||
    address.village ||
    address.suburb ||
    address.county ||
    "Name not available";

  let stateName = null;

  // Reset all states
  if (indiaStatesLayer) {
    indiaStatesLayer.eachLayer(layer => {
      layer.setStyle({
        color: "#2563eb",
        weight: 1,
        fillOpacity: 0.2,
        fillColor: "#60a5fa"
      });
    });
  }
  selectedStateLayer = null;

  // Detect Indian state
  if (country === "India" && indiaStatesLayer) {
    indiaStatesLayer.eachLayer(layer => {
      if (!selectedStateLayer && layer.getBounds().contains(e.latlng)) {
        stateName = layer.feature.properties.NAME_1;
        selectedStateLayer = layer;

        layer.setStyle({
          color: "#dc2626",
          weight: 2,
          fillOpacity: 0.5
        });

        map.fitBounds(layer.getBounds(), { padding: [20, 20] });
      }
    });
  }

  // Update climate panel
  if (stateName && climateData[stateName]) {
    document.getElementById("panelState").innerText = stateName;
    document.getElementById("panelTemp").innerText = climateData[stateName].temp;

    const causes = document.getElementById("panelCauses");
    const solutions = document.getElementById("panelSolutions");

    causes.innerHTML = "";
    solutions.innerHTML = "";

    climateData[stateName].causes.forEach(c => {
      const li = document.createElement("li");
      li.textContent = c;
      causes.appendChild(li);
    });

    climateData[stateName].solutions.forEach(s => {
      const li = document.createElement("li");
      li.textContent = s;
      solutions.appendChild(li);
    });
  }

  // Popup
  L.popup()
    .setLatLng(e.latlng)
    .setContent(`
      <b>Selected Location</b><br>
      Country: ${country}<br>
      State: ${stateName || "Not applicable"}<br>
      City/Town: ${city}
    `)
    .openOn(map);
});
