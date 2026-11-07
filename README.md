<div align="center">

<img src="assets/itiner-seal.svg" alt="Itiner logo" width="220">

# Itiner

**Plan a trip day by day on a real interactive map, and regenerate any single day without losing the stops you love.**

![HTML5](https://img.shields.io/badge/HTML5-plain%20files-16805a)
![JavaScript](https://img.shields.io/badge/JavaScript-vanilla-16805a)
![Leaflet](https://img.shields.io/badge/Leaflet-1.9.4-16805a)
![OpenStreetMap](https://img.shields.io/badge/data-OpenStreetMap-16805a)

[**Live demo**](#) · [Report a bug](../../issues)

![Itiner Application Preview](assets/mockup-hero.png)

</div>

## Table of Contents

* [Why I Built This](#why-i-built-this)
* [Features](#features)
* [Mockups](#mockup)
* [Tech Stack](#tech-stack)
* [Getting Started](#getting-started)
* [Repository Structure](#repository-structure)
* [How It Works](#how-it-works)
* [Accessibility Decisions](#accessibility-decisions)
* [Future Improvements](#future-improvements)
* [Limitations](#limitations)
* [Privacy](#privacy)
* [Author](#author)

## Why I Built This

Most travel tools provide static itineraries that are difficult to adjust. Redoing a single day's plan often requires clearing the entire schedule, and travel times are rarely tied to realistic addresses or paths.

**Itiner** treats an itinerary as an active workspace. Users define destination boundaries and trip lengths, and the application generates a day-by-day itinerary on an interactive map. Individual stops can be locked in place while single days are regenerated, custom locations can be added manually, and realistic travel estimates can be checked between locations.

The platform runs client-side using native HTML, CSS, and vanilla JavaScript without server dependencies, account requirements, build steps, or proprietary API keys.

## Features

### Dynamic Trip Planning
* **Multi-Destination Schedules:** Configure multiple trip legs with dedicated date windows (supporting up to 60 days total).
* **Flexible Management:** Edit destination names, modify travel dates, insert additional legs, or remove cities without losing existing saved stops.
* **Geographic Data Integration:** Stops draw directly from OpenStreetMap database entries (museums, parks, cultural sites, dining) grouped logically by location proximity.
* **Pacing & Interests:** Custom parameters for travel pace (relaxed, balanced, packed) matched with personal interest tags (food, history, outdoors, shopping).

### Day-by-Day Workspace
* **Structured Schedules:** Automatically organizes stops into Morning, Afternoon, and Evening chronological blocks.
* **Single-Day Regeneration:** Re-roll individual days. Mark key stops with a **Keep** flag to prevent modification during generation, backed by **Undo** history restoration.
* **Granular Editing:** Change schedule times, edit location details, reorder sequences, or swap venues.

### Mapping & Nearby Exploration
* **Interactive Leaflet Mapping:** Displays numbered markers, real-time route vectors, and day-part highlighting.
* **Proximity Search:** Locate nearby points of interest within the active destination, add custom coordinates, or paste map URLs.
* **Calculated Routing:** Calculates walking and driving routes and times between consecutive stops.

### Personalization & Localization
* **Design Themes & Dark Mode:** Six color themes (Cloud, Mint, Sky, Lilac, Sand, Night) with dedicated light/dark system toggles.
* **Multilingual Support:** Fully toggleable interface available in English and Spanish.
* **Unit Conversions:** Quick toggles for metric ($\text{km}$) and imperial ($\text{mi}$) distance units.

## Mockups

### Design Flow
![Design Preview](assets/mockup-flow.png)

### Languages
![Language Screen](assets/mockup-languages.png)

### Color Themes
![Themes Drawer](assets/mockup-themes.png)

## Tech Stack

| Layer | Used For |
| --- | --- |
| **HTML5** | Semantic structure, accessible form controls, ARIA landmarks |
| **CSS3** | Custom design properties, responsive grids, color themes, dark mode |
| **JavaScript (ES6+)** | State management, local storage persistence, route generation |
| **Leaflet 1.9.4** | Interactive map tile rendering and marker handling |
| **OpenStreetMap Services** | Geocoding (Photon / Nominatim), location fetching (Overpass API), routing (OSRM) |

## Getting Started

### Prerequisites
No build step or node package installation is required.

### Local Development

```bash
# 1. Clone the repository
git clone https://github.com/khadejia/itiner.git
cd itiner

# 2. Serve files with a static web server
python3 -m http.server 8000
```

Open `http://localhost:8000` in your web browser. 

> *Note: Serving via HTTP standard server rather than direct `file://` opening ensures open-source map services allow tile request headers.*

## Repository Structure

```text
itiner/
├── index.html              # Main application markup & DOM structure
├── css/
│   └── styles.css          # Core CSS properties, theme specifications, dark mode
├── js/
│   ├── data.js             # Internationalization dictionaries and default datasets
│   ├── generator.js        # Schedule assembly logic and time slot algorithms
│   ├── core.js             # Application state, storage handlers, modal notifications
│   ├── home.js             # Saved trip management and initial view controller
│   ├── build.js            # Map service interaction layer and OSRM compiler
│   ├── trip.js             # Interactive itinerary view and date navigation
│   ├── place-search.js     # Manual location queries and address resolution
│   ├── nearby.js           # Public transit and parking calculation algorithms
│   ├── theme.js            # Design theme controller and user options
│   └── main.js             # Entry initializations
├── assets/
│   ├── itiner-seal.svg     # Vector branding mark
│   └── screenshots/        # Application documentation assets
│       ├── home.png
│       ├── plan.png
│       ├── generating.png
│       ├── itinerary.png
│       ├── find-place.png
│       └── themes.png
├── README.md
└── LICENSE
```

## How It Works

```text
Destination Input ──> Photon / Nominatim Search ──> Location Geofence
                                                          │
                 Overpass API (OpenStreetMap) ◄───────────┘
                                  │
                                  ▼
                    Itinerary Generation Algorithm ──> Nearest-Neighbor Distance Clustering
                                                          │
                                                          ▼
                    Leaflet Map Engine + OSRM ───────> Travel Time Vector Overlay
```

1. **Location Resolution:** Search strings pass through Photon geocoding to resolve place bounding boxes and expand location queries accurately.
2. **POI Selection:** Overpass API queries gather contextual points of interest (parks, museums, food services) bounded within destination limits.
3. **Route Construction:** Stop distributions use nearest-neighbor routing optimization to group physically proximate points within identical morning/afternoon slots.
4. **Caching Layer:** Queries and geocoded nodes persist inside browser `localStorage` for 30 days to limit outbound public API traffic.

## Accessibility Decisions

* **Keyboard Traversal:** Form selection elements implement full keyboard navigation support (`Tab`, `Arrow keys`, `Enter`, `Escape`).
* **Screen Reader Context:** Interactive map markers pass descriptive text labels to ensure accessibility without sight reliance.
* **High-Contrast Themes:** Color themes maintain WCAG AA compliance across both light and dark operational settings.
* **Reduced Motion:** Page transition speeds and automated pan behaviors obey user OS level reduced motion preferences.

## Future Improvements

* [ ] Add drag-and-drop manual reordering of stops within daily schedules.
* [ ] Implement calendar export standard support (`.ics` generation).
* [ ] Support downloadable offline PDF itinerary summaries.
* [ ] Integrate local Service Worker caching for complete offline functionality.

## Limitations

* Overpass API points of interest rely on open-community contributions, which may vary in data completeness in remote regions.
* Public open-source routing servers (OSRM / Nominatim) apply rate limits under heavy request volume.
* Time estimations assume average walking and driving speeds and do not account for real-time traffic incidents.

## Privacy

All trip records, customized choices, and saved itineraries remain isolated inside your browser's `localStorage`. No user analytics tracking or external database synchronization is performed.

## Author

**Khadejia Viveros** · [Portfolio](#) · [LinkedIn](https://www.linkedin.com/in/khadejiaviveros/)