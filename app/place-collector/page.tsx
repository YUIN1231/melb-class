'use client'

import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

// ─── Types ────────────────────────────────────────────────────────────────────

interface ExtractedData {
  name: string
  category: string
  area: string
  address: string
  rating: string
  reviewCount: string
  lat: string
  lng: string
  mapsLink: string
}

interface InterviewData {
  contributorId: string
  recommendedBy: string
  country: string
  userType: string
  personalRating: string
  whyRecommend: string
  memory: string
  goodFor: string[]
  vibe: string[]
}

interface Draft extends ExtractedData, InterviewData {
  id: string
  selected: boolean
  loading: boolean
}

interface SavedPlace extends ExtractedData, InterviewData {
  id: string
  savedAt: string
}

interface Contributor {
  id: string
  name: string
  country: string
  userType: string
  notes: string
  createdAt: string
}

// ─── Constants ────────────────────────────────────────────────────────────────


const CATEGORIES = [
  'Cafe', 'Bakery', 'Restaurant', 'Bar', 'Club',
  'Vintage', 'Shopping', 'Nature', 'Viewpoint', 'Photo Spot',
  'Market', 'Job', 'Housing', 'Other',
]
const AREAS = [
  'CBD', 'Fitzroy', 'Collingwood', 'Richmond', 'South Yarra',
  'St Kilda', 'Brunswick', 'Carlton', 'Northcote', 'Prahran',
  'Docklands', 'South Melbourne', 'Footscray', 'Other',
]
const USER_TYPES = ['Student', 'Working Holiday', 'Backpacker', 'Local', 'Other']
const GOOD_FOR_OPTIONS = [
  'Student', 'Working Holiday', 'Backpacker', 'Local',
  'Solo', 'Group', 'Date', 'Study', 'Remote Work',
  'Night Out', 'Cheap Eats', 'Budget Friendly', 'Tourist',
]
const VIBE_OPTIONS = [
  'Chill', 'Local', 'Hidden Gem', 'Touristy', 'Lively',
  'Quiet', 'Creative', 'Alternative', 'Trendy', 'Luxury',
  'Nature', 'Party', 'Student Friendly', 'Community',
]
const STREETS = [
  'Collins St', 'Bourke St', 'Flinders Lane', 'Smith St', 'Brunswick St',
  'Gertrude St', 'Chapel St', 'Fitzroy St', 'High St', 'Victoria St',
  'Elizabeth St', 'Swanston St', 'Russell St', 'Exhibition St',
]

const EMPTY_INTERVIEW: InterviewData = {
  contributorId: '',
  recommendedBy: '', country: '', userType: '',
  personalRating: '',
  whyRecommend: '', memory: '',
  goodFor: [], vibe: [],
}

function contributorLabel(c: Contributor, all: Contributor[]): string {
  const dupes = all.filter(x => x.name === c.name)
  if (dupes.length > 1) return `${c.name} — ${c.country || '?'} — ${c.userType || '?'}`
  return c.name
}

// ─── Extractor ────────────────────────────────────────────────────────────────
// Integration point: replace the body of extractPlaceData with a real
// Google Places API call when ready. Signature must not change.

function inferCategory(name: string): string {
  const n = name.toLowerCase()
  if (/coffee|cafe|roast|espresso|brew/.test(n)) return 'Cafe'
  if (/bak[ei]|pastry|bread/.test(n)) return 'Bakery'
  if (/bar|pub|brewery|wine|beer|cocktail|tap/.test(n)) return 'Bar'
  if (/club|nightclub/.test(n)) return 'Club'
  if (/restaurant|kitchen|diner|bistro|grill|thai|chinese|japanese|italian|pizza|burger|sushi|ramen|noodle|curry|taco|kebab/.test(n)) return 'Restaurant'
  if (/vintage|thrift|second.?hand/.test(n)) return 'Vintage'
  if (/market/.test(n)) return 'Market'
  if (/view|lookout|skyline/.test(n)) return 'Viewpoint'
  if (/park|garden|reserve|nature|forest/.test(n)) return 'Nature'
  if (/shop|store|boutique|mall/.test(n)) return 'Shopping'
  return 'Other'
}

function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)] }

function mockCoords(): { lat: string; lng: string } {
  return {
    lat: (-37.814 + (Math.random() - 0.5) * 0.18).toFixed(6),
    lng: (144.963 + (Math.random() - 0.5) * 0.22).toFixed(6),
  }
}

async function extractPlaceData(url: string): Promise<ExtractedData> {
  let name = ''
  let lat = ''
  let lng = ''

  try {
    const u = new URL(url.trim())
    const placeMatch = u.pathname.match(/\/place\/([^/@?+]+)/)
    if (placeMatch) name = decodeURIComponent(placeMatch[1]).replace(/\+/g, ' ')
    if (!name) {
      const q = u.searchParams.get('q')
      if (q) name = q.replace(/\+/g, ' ')
    }
    const coordMatch = u.pathname.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/)
    if (coordMatch) { lat = coordMatch[1]; lng = coordMatch[2] }
  } catch {}

  // Simulate async latency — remove when using real API
  await new Promise(r => setTimeout(r, 300 + Math.random() * 500))

  const category = inferCategory(name)
  const area = pick(AREAS.slice(0, -1))
  const coords = lat ? { lat, lng } : mockCoords()

  return {
    name: name || '',
    category,
    area,
    address: `${Math.floor(1 + Math.random() * 280)} ${pick(STREETS)}, ${area} VIC`,
    rating: (4.0 + Math.random() * 0.9).toFixed(1),
    reviewCount: String(Math.floor(50 + Math.random() * 2500)),
    lat: coords.lat,
    lng: coords.lng,
    mapsLink: url.trim(),
  }
}

// ─── CSV ──────────────────────────────────────────────────────────────────────

function toCSV(places: SavedPlace[]): string {
  const cols: (keyof SavedPlace)[] = [
    'name', 'category', 'area', 'address', 'rating', 'reviewCount', 'lat', 'lng', 'mapsLink',
    'contributorId', 'recommendedBy', 'country', 'userType', 'personalRating',
    'whyRecommend', 'memory', 'goodFor', 'vibe', 'savedAt',
  ]
  const headers = [
    'Name', 'Category', 'Area', 'Address', 'Rating', 'Review Count', 'Lat', 'Lng', 'Maps Link',
    'Contributor ID', 'Recommended By', 'Country', 'User Type', 'Personal Rating',
    'Why Recommend', 'Memory', 'Good For', 'Vibe', 'Saved At',
  ]
  const esc = (v: string | string[]) => {
    const s = Array.isArray(v) ? v.join(', ') : (v || '')
    return `"${s.replace(/"/g, '""')}"`
  }
  return [
    headers.map(h => `"${h}"`).join(','),
    ...places.map(p => cols.map(k => esc(p[k] as string | string[])).join(',')),
  ].join('\n')
}

// ─── CSS ──────────────────────────────────────────────────────────────────────

const CSS = `
.pc-main {
  min-height: 100svh;
  background: var(--bg);
  color: var(--text);
  padding: 24px 20px 80px;
}

/* Header */
.pc-header {
  display: flex;
  align-items: baseline;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 24px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--border-2);
}
.pc-eyebrow {
  font-family: var(--font-space);
  font-size: 10px;
  letter-spacing: 0.24em;
  text-transform: uppercase;
  color: var(--gold);
}
.pc-title {
  font-family: var(--font-display);
  font-style: italic;
  font-size: clamp(1.6rem, 3vw, 2.2rem);
  font-weight: 400;
}
.pc-header-stats { margin-left: auto; display: flex; gap: 8px; align-items: center; }
.pc-badge {
  font-family: var(--font-space);
  font-size: 11px;
  letter-spacing: 0.07em;
  padding: 3px 10px;
  border-radius: 20px;
}
.pc-badge-draft { background: var(--gold-glow); color: var(--gold); border: 1px solid var(--gold-dim); }
.pc-badge-saved { background: var(--surface); color: var(--text-2); border: 1px solid var(--border-2); }

/* Toast */
.pc-toast {
  position: fixed; top: 20px; right: 20px; z-index: 300;
  padding: 10px 16px; border-radius: 6px;
  font-family: var(--font-space); font-size: 13px; font-weight: 500;
  box-shadow: 0 4px 20px rgba(0,0,0,0.15);
  animation: pc-fadein 0.2s ease;
}
.pc-toast-ok  { background: var(--text); color: var(--bg); }
.pc-toast-err { background: #b94040; color: #fff; }
@keyframes pc-fadein {
  from { opacity: 0; transform: translateY(-6px); }
  to   { opacity: 1; transform: translateY(0); }
}

/* Grid */
.pc-grid {
  display: grid;
  gap: 18px;
  grid-template-columns: 1fr;
  align-items: start;
}

/* Mobile order: input → drafts → saved → bulk/contributors */
.pc-col-input     { order: 1; }
.pc-col-center    { order: 2; }
.pc-col-right     { order: 3; }
.pc-col-secondary { order: 4; display: flex; flex-direction: column; gap: 14px; }

@media (min-width: 1100px) {
  .pc-grid {
    grid-template-columns: 252px 1fr 348px;
    grid-template-areas:
      "input     center right"
      "secondary center right";
    grid-template-rows: auto 1fr;
  }
  .pc-col-input     { grid-area: input; align-self: start; }
  .pc-col-secondary { grid-area: secondary; align-self: start; position: sticky; top: 20px; max-height: calc(100vh - 44px); overflow-y: auto; }
  .pc-col-center    { grid-area: center; }
  .pc-col-right     { grid-area: right; position: sticky; top: 20px; max-height: calc(100vh - 44px); overflow-y: auto; }
}

/* Cards */
.pc-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 18px;
}
.pc-card-title {
  font-family: var(--font-display);
  font-style: italic;
  font-size: 1rem;
  font-weight: 500;
  margin-bottom: 14px;
}

/* Form elements */
.pc-label {
  display: block;
  font-family: var(--font-space);
  font-size: 10px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--text-3);
  margin-bottom: 4px;
}
.pc-input, .pc-textarea, .pc-select {
  display: block; width: 100%;
  background: var(--bg);
  border: 1px solid var(--border-2);
  border-radius: 4px;
  padding: 8px 10px;
  font-family: var(--font-space);
  font-size: 13px;
  color: var(--text);
  outline: none;
  transition: border-color 0.15s;
}
.pc-input:focus, .pc-textarea:focus, .pc-select:focus { border-color: var(--gold); }
.pc-textarea { resize: vertical; }
.pc-input-sm, .pc-textarea-sm, .pc-select-sm { font-size: 12px; padding: 6px 8px; }
.pc-textarea-sm { resize: none; }
.pc-field { margin-bottom: 10px; }
.pc-row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 10px; }
.pc-row-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 10px; }
.pc-section-label {
  font-family: var(--font-space);
  font-size: 10px; letter-spacing: 0.2em; text-transform: uppercase;
  color: var(--gold-dim); margin-bottom: 12px;
}
.pc-hint { font-family: var(--font-space); font-size: 11px; color: var(--text-3); text-align: center; margin-top: 8px; }

/* Bulk header */
.pc-bulk-header { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.pc-checkbox-wrap {
  display: flex; align-items: center; gap: 6px;
  font-family: var(--font-space); font-size: 12px; color: var(--text-2);
  cursor: pointer; user-select: none;
}
.pc-checkbox { accent-color: var(--gold); cursor: pointer; width: 14px; height: 14px; }

/* Buttons */
.pc-btn-add-place {
  width: 100%;
  background: var(--gold); color: #fff;
  border: none; border-radius: 8px; padding: 16px 14px;
  font-family: var(--font-space); font-size: 14px;
  font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase;
  cursor: pointer; transition: opacity 0.15s;
  display: flex; align-items: center; justify-content: center; gap: 8px;
}
.pc-btn-add-place:hover { opacity: 0.88; }

.pc-url-section {
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px solid var(--border-2);
}
.pc-url-label {
  font-family: var(--font-space); font-size: 10px;
  letter-spacing: 0.18em; text-transform: uppercase;
  color: var(--text-3); margin-bottom: 6px;
}

.pc-btn-extract {
  width: 100%; margin-top: 10px;
  background: var(--text); color: var(--bg);
  border: none; border-radius: 4px; padding: 10px 14px;
  font-family: var(--font-space); font-size: 12px;
  letter-spacing: 0.1em; text-transform: uppercase;
  cursor: pointer; transition: opacity 0.15s;
}
.pc-btn-extract:disabled { opacity: 0.35; cursor: not-allowed; }
.pc-btn-extract:not(:disabled):hover { opacity: 0.8; }

.pc-btn-apply {
  width: 100%; margin-top: 4px;
  background: var(--gold-glow); color: var(--gold);
  border: 1px solid var(--gold-dim);
  border-radius: 4px; padding: 9px;
  font-family: var(--font-space); font-size: 12px;
  letter-spacing: 0.08em; text-transform: uppercase;
  cursor: pointer; transition: background 0.15s;
}
.pc-btn-apply:hover { background: rgba(168,104,40,0.14); }

.pc-btn-save-all {
  width: 100%; margin-top: 8px;
  background: var(--gold); color: #fff;
  border: none; border-radius: 4px; padding: 10px;
  font-family: var(--font-space); font-size: 12px;
  font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase;
  cursor: pointer; transition: opacity 0.15s;
}
.pc-btn-save-all:hover { opacity: 0.88; }

.pc-btn-export {
  background: none; border: 1px solid var(--gold); color: var(--gold);
  border-radius: 4px; padding: 5px 12px;
  font-family: var(--font-space); font-size: 11px;
  letter-spacing: 0.1em; text-transform: uppercase;
  cursor: pointer; transition: background 0.15s; white-space: nowrap;
}
.pc-btn-export:hover { background: var(--gold-glow); }

.pc-btn-delete {
  background: none; border: none; cursor: pointer;
  color: var(--text-3); font-size: 18px; line-height: 1;
  padding: 2px 5px; flex-shrink: 0; border-radius: 3px;
  transition: color 0.15s, background 0.15s;
}
.pc-btn-delete:hover { color: var(--text); background: var(--surface-2); }

/* Empty state */
.pc-empty-state {
  text-align: center; padding: 56px 24px;
  border: 1px dashed var(--border-2);
  background: transparent;
}
.pc-empty-icon { font-size: 28px; margin-bottom: 10px; }
.pc-empty-title {
  font-family: var(--font-display); font-style: italic;
  font-size: 1.1rem; font-weight: 400; margin-bottom: 8px;
}
.pc-empty-sub { font-family: var(--font-space); font-size: 13px; color: var(--text-2); line-height: 1.6; }

/* Draft cards */
.pc-draft-list { display: flex; flex-direction: column; gap: 14px; }

.pc-draft-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 14px 16px 16px;
  transition: border-color 0.15s, box-shadow 0.15s;
}
.pc-draft-card.pc-draft-selected {
  border-color: var(--gold-dim);
  box-shadow: 0 0 0 1px var(--gold-dim);
}
.pc-draft-card.pc-draft-card-warn {
  border-color: rgba(168, 104, 40, 0.35);
}

.pc-draft-header {
  display: flex; align-items: center; gap: 10px; margin-bottom: 10px;
}
.pc-draft-name-input {
  display: block; width: 100%;
  background: var(--bg);
  border: 1px solid var(--border-2);
  border-radius: 4px;
  font-family: var(--font-space); font-size: 14px; font-weight: 600;
  color: var(--text); outline: none; padding: 8px 10px;
  transition: border-color 0.15s, box-shadow 0.15s;
  margin-bottom: 10px;
}
.pc-draft-name-input:focus { border-color: var(--gold); }
.pc-draft-name-input:disabled { opacity: 0.45; }
.pc-draft-name-empty {
  border-color: var(--gold) !important;
  box-shadow: 0 0 0 2px var(--gold-glow);
  background: rgba(168, 104, 40, 0.04);
}

.pc-draft-meta {
  display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 6px;
}
.pc-draft-pill {
  background: var(--bg);
  border: 1px solid var(--border-2);
  border-radius: 4px; padding: 3px 8px;
  font-family: var(--font-space); font-size: 11px; color: var(--text-2);
  cursor: pointer; outline: none;
  transition: border-color 0.15s;
}
.pc-draft-pill:focus { border-color: var(--gold); }
.pc-draft-rating { font-family: var(--font-space); font-size: 12px; color: var(--gold); font-weight: 600; }
.pc-draft-reviews { font-family: var(--font-space); font-size: 11px; color: var(--text-3); }
.pc-draft-address { font-family: var(--font-space); font-size: 11px; color: var(--text-2); margin-bottom: 2px; }
.pc-draft-coords { font-family: var(--font-space); font-size: 10px; color: var(--text-3); margin-bottom: 4px; letter-spacing: 0.03em; }

.pc-mock-tag {
  display: inline-block;
  font-family: var(--font-space); font-size: 9px;
  letter-spacing: 0.14em; text-transform: uppercase;
  color: var(--text-3); border: 1px solid var(--border);
  border-radius: 3px; padding: 1px 5px; margin-bottom: 8px;
}

.pc-draft-divider { height: 1px; background: var(--border); margin: 12px 0 10px; }

.pc-loading {
  font-family: var(--font-space); font-size: 12px; color: var(--text-3);
  padding: 12px 0; animation: pc-pulse 1.4s infinite;
}
@keyframes pc-pulse {
  0%, 100% { opacity: 0.4; }
  50% { opacity: 1; }
}

.pc-btn-save-draft {
  margin-top: 10px; width: 100%;
  background: var(--text); color: var(--bg);
  border: none; border-radius: 4px; padding: 9px;
  font-family: var(--font-space); font-size: 12px;
  letter-spacing: 0.08em; text-transform: uppercase;
  cursor: pointer; transition: opacity 0.15s;
}
.pc-btn-save-draft:hover:not(:disabled) { opacity: 0.8; }
.pc-btn-save-draft:disabled { opacity: 0.3; cursor: not-allowed; }

/* Saved places */
.pc-table-header {
  display: flex; align-items: center; justify-content: space-between;
  gap: 12px; margin-bottom: 14px;
}
.pc-table-header .pc-card-title { margin-bottom: 0; }
.pc-empty { font-family: var(--font-space); font-size: 13px; color: var(--text-3); text-align: center; padding: 32px 0; }

.pc-saved-item {
  display: flex; gap: 8px; align-items: flex-start;
  padding: 9px 6px; border-radius: 4px;
  border-bottom: 1px solid var(--border);
}
.pc-saved-item:last-child { border-bottom: none; }
.pc-saved-item-alt { background: var(--bg); }
.pc-saved-body { flex: 1; min-width: 0; }
.pc-saved-name { font-family: var(--font-space); font-size: 12px; font-weight: 500; margin-bottom: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pc-saved-meta { font-family: var(--font-space); font-size: 11px; color: var(--text-2); margin-bottom: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pc-saved-by { font-family: var(--font-space); font-size: 10px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--gold); margin-bottom: 2px; }
.pc-saved-link { font-family: var(--font-space); font-size: 11px; color: var(--gold-bright); text-decoration: none; }
.pc-saved-link:hover { text-decoration: underline; }

/* Tabs */
.pc-tabs {
  display: flex;
  gap: 0;
  margin-bottom: 20px;
  border-bottom: 1px solid var(--border-2);
}
.pc-tab {
  background: none;
  border: none;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
  padding: 8px 18px;
  font-family: var(--font-space);
  font-size: 12px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--text-3);
  cursor: pointer;
  transition: color 0.15s, border-color 0.15s;
}
.pc-tab:hover { color: var(--text-2); }
.pc-tab-active { color: var(--text); border-bottom-color: var(--gold); }

/* Filter bar */
.pc-filters {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 14px;
  padding: 12px 14px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 8px;
}
.pc-search-input {
  background: var(--bg);
  border: 1px solid var(--border-2);
  border-radius: 4px;
  padding: 7px 10px;
  font-family: var(--font-space);
  font-size: 13px;
  color: var(--text);
  outline: none;
  width: 220px;
  transition: border-color 0.15s;
}
.pc-search-input:focus { border-color: var(--gold); }
.pc-filter-sel {
  background: var(--bg);
  border: 1px solid var(--border-2);
  border-radius: 4px;
  padding: 7px 10px;
  font-family: var(--font-space);
  font-size: 12px;
  color: var(--text);
  outline: none;
  cursor: pointer;
  transition: border-color 0.15s;
}
.pc-filter-sel:focus { border-color: var(--gold); }
.pc-filter-clear {
  background: none;
  border: 1px solid var(--border-2);
  border-radius: 4px;
  padding: 7px 12px;
  font-family: var(--font-space);
  font-size: 12px;
  color: var(--text-2);
  cursor: pointer;
  transition: border-color 0.15s, color 0.15s;
}
.pc-filter-clear:hover { border-color: var(--gold); color: var(--text); }
.pc-filter-count {
  font-family: var(--font-space);
  font-size: 12px;
  color: var(--text-3);
  white-space: nowrap;
}

/* Table */
.pc-tbl-wrap {
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  border: 1px solid var(--border);
  border-radius: 8px;
}
.pc-tbl {
  width: 100%;
  border-collapse: collapse;
  font-family: var(--font-space);
  font-size: 12px;
}
.pc-th {
  background: var(--surface);
  border-bottom: 1px solid var(--border-2);
  padding: 10px 12px;
  text-align: left;
  font-size: 10px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--text-3);
  white-space: nowrap;
  position: sticky;
  top: 0;
  z-index: 1;
}
.pc-th-num { width: 36px; text-align: center; }
.pc-td {
  padding: 9px 12px;
  border-bottom: 1px solid var(--border);
  vertical-align: top;
  color: var(--text);
  max-width: 180px;
}
.pc-tr:last-child .pc-td { border-bottom: none; }
.pc-tr:nth-child(even) .pc-td { background: var(--surface); }
.pc-tr:hover .pc-td { background: var(--gold-glow); }
.pc-td-num { text-align: center; color: var(--text-3); font-size: 11px; }
.pc-td-name { font-weight: 500; min-width: 140px; max-width: 200px; }
.pc-td-stars { white-space: nowrap; }
.pc-td-tags { max-width: 160px; color: var(--text-2); white-space: normal; }
.pc-td-why { max-width: 200px; white-space: normal; color: var(--text-2); }
.pc-td-action { width: 32px; text-align: center; }
.pc-td-empty { color: var(--text-3); }
.pc-tbl-link { color: var(--gold-bright); text-decoration: none; font-weight: 500; }
.pc-tbl-link:hover { text-decoration: underline; }

/* Contributors panel */
.pc-contrib-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-top: 6px;
  max-height: 200px;
  overflow-y: auto;
}
.pc-contrib-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 8px;
  border-radius: 4px;
  border-bottom: 1px solid var(--border);
}
.pc-contrib-item:last-child { border-bottom: none; }
.pc-contrib-body { flex: 1; min-width: 0; }
.pc-contrib-name {
  font-family: var(--font-space);
  font-size: 12px;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.pc-contrib-meta {
  font-family: var(--font-space);
  font-size: 10px;
  color: var(--text-3);
  letter-spacing: 0.04em;
}
.pc-btn-del-contrib {
  background: none; border: none; cursor: pointer;
  color: var(--text-3); font-size: 15px; padding: 1px 3px;
  border-radius: 2px; transition: color 0.12s; flex-shrink: 0;
}
.pc-btn-del-contrib:hover { color: var(--text); }

/* Contributor picker (inline) */
.pc-cpick-row {
  display: flex;
  gap: 6px;
  align-items: flex-start;
}
.pc-cpick-select {
  flex: 1;
  background: var(--bg);
  border: 1px solid var(--border-2);
  border-radius: 4px;
  padding: 7px 8px;
  font-family: var(--font-space);
  font-size: 12px;
  color: var(--text);
  outline: none;
  cursor: pointer;
  transition: border-color 0.15s;
}
.pc-cpick-select:focus { border-color: var(--gold); }

.pc-btn-new-c {
  background: none;
  border: 1px solid var(--border-2);
  border-radius: 4px;
  padding: 7px 10px;
  font-family: var(--font-space);
  font-size: 11px;
  color: var(--text-2);
  cursor: pointer;
  white-space: nowrap;
  transition: border-color 0.15s, color 0.15s;
  flex-shrink: 0;
}
.pc-btn-new-c:hover { border-color: var(--gold); color: var(--gold); }

.pc-cpick-form {
  margin-top: 8px;
  padding: 10px 12px;
  background: var(--bg);
  border: 1px solid var(--border-2);
  border-radius: 6px;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.pc-btn-save-c {
  width: 100%;
  background: var(--text); color: var(--bg);
  border: none; border-radius: 4px; padding: 8px;
  font-family: var(--font-space); font-size: 11px;
  letter-spacing: 0.08em; text-transform: uppercase;
  cursor: pointer; transition: opacity 0.15s;
}
.pc-btn-save-c:disabled { opacity: 0.3; cursor: not-allowed; }
.pc-btn-save-c:not(:disabled):hover { opacity: 0.8; }

.pc-contrib-tag {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: var(--gold-glow);
  border: 1px solid var(--gold-dim);
  border-radius: 20px;
  padding: 3px 12px;
  font-family: var(--font-space);
  font-size: 11px;
  color: var(--gold);
  margin-bottom: 8px;
}
.pc-contrib-tag button {
  background: none; border: none; cursor: pointer;
  color: var(--gold-dim); font-size: 14px; line-height: 1;
  padding: 0; transition: color 0.12s;
}
.pc-contrib-tag button:hover { color: var(--gold); }

/* Draft number + maps link header */
.pc-draft-top {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}
.pc-draft-num {
  font-family: var(--font-space);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--text-3);
  background: var(--surface-2);
  border: 1px solid var(--border-2);
  border-radius: 3px;
  padding: 2px 7px;
  flex-shrink: 0;
}
.pc-draft-maps-link {
  flex: 1; min-width: 0;
  font-family: var(--font-space);
  font-size: 11px;
  color: var(--gold-bright);
  text-decoration: none;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  display: block;
}
.pc-draft-maps-link:hover { text-decoration: underline; }
.pc-draft-no-link {
  flex: 1;
  font-family: var(--font-space);
  font-size: 11px;
  color: var(--text-3);
  font-style: italic;
}

/* Completion counter */
.pc-progress-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
  padding: 10px 14px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 6px;
}
.pc-progress-text {
  font-family: var(--font-space);
  font-size: 12px;
  color: var(--text-2);
  white-space: nowrap;
}
.pc-progress-text strong { color: var(--gold); }
.pc-progress-track {
  flex: 1;
  height: 4px;
  background: var(--border-2);
  border-radius: 2px;
  overflow: hidden;
}
.pc-progress-fill {
  height: 100%;
  background: var(--gold);
  border-radius: 2px;
  transition: width 0.3s ease;
}

/* Chip selectors */
.pc-chip-group {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  padding: 4px 0 6px;
}
.pc-chip {
  background: var(--bg);
  border: 1px solid var(--border-2);
  border-radius: 20px;
  padding: 4px 11px;
  font-family: var(--font-space);
  font-size: 11px;
  color: var(--text-2);
  cursor: pointer;
  transition: border-color 0.1s, background 0.1s, color 0.1s;
  white-space: nowrap;
  line-height: 1.4;
}
.pc-chip:hover {
  border-color: var(--gold);
  color: var(--text);
}
.pc-chip-on {
  background: var(--gold);
  border-color: var(--gold);
  color: #fff;
  font-weight: 500;
}

/* ── Mobile ────────────────────────────────────────────────────────────── */
@media (max-width: 640px) {
  .pc-main { padding: 14px 10px 60px; }

  /* Header */
  .pc-title { font-size: 1.3rem; }
  .pc-header { gap: 8px; margin-bottom: 16px; }

  /* Tabs — 44px min touch target */
  .pc-tab { padding: 0 12px; font-size: 11px; min-height: 44px; display: inline-flex; align-items: center; }

  /* Filter bar — stack vertically */
  .pc-filters { flex-direction: column; align-items: stretch; gap: 6px; }
  .pc-search-input { width: 100%; }
  .pc-filter-sel { width: 100%; }
  .pc-filter-count { text-align: center; }
  .pc-btn-export { width: 100%; text-align: center; margin-left: 0 !important; }

  /* Bigger touch targets */
  .pc-btn-delete { min-width: 40px; min-height: 40px; font-size: 20px; display: inline-flex; align-items: center; justify-content: center; }
  .pc-btn-del-contrib { min-width: 36px; min-height: 36px; }
  .pc-chip { padding: 6px 12px; }
  .pc-star { font-size: 24px; }

  /* Stack 2-col rows */
  .pc-row-2 { grid-template-columns: 1fr; }

  /* Draft card */
  .pc-draft-top { flex-wrap: wrap; }
  .pc-draft-maps-link { min-width: 0; max-width: calc(100% - 80px); }

  /* Bulk apply */
  .pc-bulk-header { flex-wrap: wrap; gap: 6px; }
}

/* Star rating */
.pc-stars {
  display: inline-flex;
  gap: 3px;
}
.pc-star {
  background: none; border: none; padding: 0;
  font-size: 20px; line-height: 1;
  cursor: pointer;
  color: var(--border-2);
  transition: color 0.1s, transform 0.1s;
  user-select: none;
}
.pc-star.filled { color: var(--gold); }
.pc-star:hover  { transform: scale(1.15); }

.pc-star-sm { font-size: 14px; }

.pc-star-label {
  font-family: var(--font-space);
  font-size: 11px;
  color: var(--text-2);
  margin-left: 6px;
  vertical-align: middle;
}
.pc-personal-rating-row {
  display: flex;
  align-items: center;
  gap: 0;
  padding: 4px 0 8px;
}
`

// ─── Chip Selectors ──────────────────────────────────────────────────────────

function ChipSingle({ options, value, onChange }: {
  options: string[]
  value: string
  onChange: (v: string) => void
}) {
  return (
    <div className="pc-chip-group">
      {options.map(opt => (
        <button
          key={opt}
          type="button"
          className={`pc-chip${value === opt ? ' pc-chip-on' : ''}`}
          onClick={() => onChange(value === opt ? '' : opt)}
        >
          {opt}
        </button>
      ))}
    </div>
  )
}

function ChipMulti({ options, value, onChange }: {
  options: string[]
  value: string[]
  onChange: (v: string[]) => void
}) {
  function toggle(opt: string) {
    onChange(value.includes(opt) ? value.filter(v => v !== opt) : [...value, opt])
  }
  return (
    <div className="pc-chip-group">
      {options.map(opt => (
        <button
          key={opt}
          type="button"
          className={`pc-chip${value.includes(opt) ? ' pc-chip-on' : ''}`}
          onClick={() => toggle(opt)}
        >
          {opt}
        </button>
      ))}
    </div>
  )
}

// ─── Star Rating ─────────────────────────────────────────────────────────────

const STAR_LABELS: Record<number, string> = {
  1: 'Not recommended',
  2: 'Average',
  3: 'Good',
  4: 'Highly recommended',
  5: 'Must visit',
}

interface StarRatingProps {
  value: string        // '1'–'5' or ''
  onChange: (v: string) => void
  size?: 'normal' | 'sm'
  readOnly?: boolean
}

function StarRating({ value, onChange, size = 'normal', readOnly = false }: StarRatingProps) {
  const [hovered, setHovered] = useState(0)
  const filled = hovered || Number(value) || 0
  const label  = hovered ? STAR_LABELS[hovered] : (value ? STAR_LABELS[Number(value)] : '')
  const cls    = size === 'sm' ? 'pc-star pc-star-sm' : 'pc-star'

  return (
    <span className="pc-stars">
      {[1, 2, 3, 4, 5].map(n => (
        <button
          key={n}
          type="button"
          className={`${cls}${n <= filled ? ' filled' : ''}`}
          onClick={() => !readOnly && onChange(value === String(n) ? '' : String(n))}
          onMouseEnter={() => !readOnly && setHovered(n)}
          onMouseLeave={() => !readOnly && setHovered(0)}
          title={readOnly ? undefined : STAR_LABELS[n]}
          aria-label={STAR_LABELS[n]}
          disabled={readOnly}
          style={readOnly ? { cursor: 'default' } : undefined}
        >
          ★
        </button>
      ))}
      {!readOnly && label && <span className="pc-star-label">{label}</span>}
    </span>
  )
}

// ─── Draft Card ───────────────────────────────────────────────────────────────

interface DraftCardProps {
  draft: Draft
  draftNumber: number
  contributors: Contributor[]
  onChange: (updates: Partial<Draft>) => void
  onSave: () => void
  onDelete: () => void
  onAddContributor: (c: Contributor) => void
}

function DraftCard({ draft, draftNumber, contributors, onChange, onSave, onDelete, onAddContributor }: DraftCardProps) {
  const nameMissing = !draft.name.trim()

  return (
    <div className={`pc-draft-card${draft.selected ? ' pc-draft-selected' : ''}${nameMissing && !draft.loading ? ' pc-draft-card-warn' : ''}`}>

      {/* Top bar: draft number + maps link + controls */}
      <div className="pc-draft-top">
        <input
          type="checkbox"
          checked={draft.selected}
          onChange={e => onChange({ selected: e.target.checked })}
          className="pc-checkbox"
        />
        <span className="pc-draft-num">Draft #{draftNumber}</span>
        {draft.mapsLink
          ? <a href={draft.mapsLink} target="_blank" rel="noopener noreferrer" className="pc-draft-maps-link" title={draft.mapsLink}>
              ↗ {draft.mapsLink}
            </a>
          : <span className="pc-draft-no-link">No link</span>
        }
        <button className="pc-btn-delete" onClick={onDelete} title="Remove">×</button>
      </div>

      {/* Place Name — always first, always required */}
      <label className="pc-label">Place Name *</label>
      <input
        className={`pc-draft-name-input${nameMissing ? ' pc-draft-name-empty' : ''}`}
        value={draft.name}
        onChange={e => onChange({ name: e.target.value })}
        disabled={draft.loading}
        placeholder="Paste place name here"
        autoFocus={false}
      />

      {draft.loading ? (
        <p className="pc-loading">Extracting place data…</p>
      ) : (
        <>
          {/* Extracted meta — all editable */}
          <div className="pc-draft-meta">
            <select
              className="pc-draft-pill"
              value={draft.category}
              onChange={e => onChange({ category: e.target.value })}
            >
              <option value="">Category</option>
              {CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </select>
            <select
              className="pc-draft-pill"
              value={draft.area}
              onChange={e => onChange({ area: e.target.value })}
            >
              <option value="">Area</option>
              {AREAS.map(a => <option key={a}>{a}</option>)}
            </select>
            {draft.rating && (
              <span className="pc-draft-rating">★ {draft.rating}</span>
            )}
            {draft.reviewCount && (
              <span className="pc-draft-reviews">
                ({Number(draft.reviewCount).toLocaleString()} reviews)
              </span>
            )}
          </div>

          <span className="pc-mock-tag">mock data — replace with Places API</span>

          {draft.address && <p className="pc-draft-address">📍 {draft.address}</p>}
          {draft.lat && draft.lng && (
            <p className="pc-draft-coords">{draft.lat}, {draft.lng}</p>
          )}

          <div className="pc-draft-divider" />

          {/* Contributor */}
          <div className="pc-field">
            <label className="pc-label">Contributor</label>
            <ContributorPicker
              contributors={contributors}
              value={draft.contributorId}
              onChange={(id, c) => {
                const updates: Partial<Draft> = { contributorId: id }
                if (c) {
                  updates.recommendedBy = c.name
                  updates.country       = c.country
                  updates.userType      = c.userType
                }
                onChange(updates)
              }}
              onAdd={onAddContributor}
            />
          </div>

          {/* Interview fields */}
          <div className="pc-row-2">
            <div>
              <label className="pc-label">Recommended By</label>
              <input
                className="pc-input pc-input-sm"
                value={draft.recommendedBy}
                onChange={e => onChange({ recommendedBy: e.target.value })}
                placeholder="Name"
              />
            </div>
            <div>
              <label className="pc-label">Country</label>
              <input
                className="pc-input pc-input-sm"
                value={draft.country}
                onChange={e => onChange({ country: e.target.value })}
                placeholder="e.g. Japan"
              />
            </div>
          </div>

          <div className="pc-field">
            <label className="pc-label">User Type</label>
            <ChipSingle
              options={USER_TYPES}
              value={draft.userType}
              onChange={v => onChange({ userType: v })}
            />
          </div>

          <div className="pc-field">
            <label className="pc-label">Personal Rating</label>
            <div className="pc-personal-rating-row">
              <StarRating
                value={draft.personalRating}
                onChange={v => onChange({ personalRating: v })}
              />
            </div>
          </div>

          <div className="pc-field">
            <label className="pc-label">Why Recommend It</label>
            <textarea
              className="pc-textarea pc-textarea-sm"
              rows={2}
              value={draft.whyRecommend}
              onChange={e => onChange({ whyRecommend: e.target.value })}
              placeholder="What made them recommend it?"
            />
          </div>

          <div className="pc-field">
            <label className="pc-label">Memory</label>
            <textarea
              className="pc-textarea pc-textarea-sm"
              rows={2}
              value={draft.memory}
              onChange={e => onChange({ memory: e.target.value })}
              placeholder="A specific memory…"
            />
          </div>

          <div className="pc-field">
            <label className="pc-label">Good For</label>
            <ChipMulti
              options={GOOD_FOR_OPTIONS}
              value={draft.goodFor}
              onChange={v => onChange({ goodFor: v })}
            />
          </div>

          <div className="pc-field">
            <label className="pc-label">Vibe</label>
            <ChipMulti
              options={VIBE_OPTIONS}
              value={draft.vibe}
              onChange={v => onChange({ vibe: v })}
            />
          </div>

          <button
            className="pc-btn-save-draft"
            onClick={onSave}
            disabled={nameMissing}
            title={nameMissing ? 'Enter a place name first' : undefined}
          >
            Save Place →
          </button>
        </>
      )}
    </div>
  )
}

// ─── Contributor Picker ───────────────────────────────────────────────────────

interface ContributorPickerProps {
  contributors: Contributor[]
  value: string                                        // contributorId
  onChange: (id: string, c: Contributor | null) => void
  onAdd: (c: Contributor) => void
}

function ContributorPicker({ contributors, value, onChange, onAdd }: ContributorPickerProps) {
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({ name: '', country: '', userType: '', notes: '' })

  const selected = contributors.find(c => c.id === value) || null

  function handleAdd() {
    if (!form.name.trim()) return
    const c: Contributor = {
      id: `c-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      name: form.name.trim(),
      country: form.country.trim(),
      userType: form.userType,
      notes: form.notes.trim(),
      createdAt: new Date().toISOString(),
    }
    onAdd(c)
    onChange(c.id, c)
    setForm({ name: '', country: '', userType: '', notes: '' })
    setAdding(false)
  }

  return (
    <div>
      {selected ? (
        <div className="pc-contrib-tag">
          <span>{contributorLabel(selected, contributors)}</span>
          <button onClick={() => onChange('', null)} title="Clear">×</button>
        </div>
      ) : (
        <div className="pc-cpick-row">
          <select
            className="pc-cpick-select"
            value=""
            onChange={e => {
              const id = e.target.value
              onChange(id, contributors.find(c => c.id === id) || null)
            }}
          >
            <option value="">— Select contributor —</option>
            {contributors.map(c => (
              <option key={c.id} value={c.id}>{contributorLabel(c, contributors)}</option>
            ))}
          </select>
          <button className="pc-btn-new-c" onClick={() => setAdding(a => !a)}>
            {adding ? '✕ Cancel' : '+ New'}
          </button>
        </div>
      )}

      {!selected && adding && (
        <div className="pc-cpick-form">
          <input
            className="pc-input pc-input-sm"
            value={form.name}
            onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
            placeholder="Name *"
            autoFocus
          />
          <div className="pc-row-2">
            <input
              className="pc-input pc-input-sm"
              value={form.country}
              onChange={e => setForm(p => ({ ...p, country: e.target.value }))}
              placeholder="Country"
            />
            <select
              className="pc-select pc-select-sm"
              value={form.userType}
              onChange={e => setForm(p => ({ ...p, userType: e.target.value }))}
            >
              <option value="">User Type</option>
              {USER_TYPES.map(t => <option key={t}>{t}</option>)}
            </select>
          </div>
          <input
            className="pc-input pc-input-sm"
            value={form.notes}
            onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
            placeholder="Notes (optional)"
          />
          <button className="pc-btn-save-c" onClick={handleAdd} disabled={!form.name.trim()}>
            Save Contributor
          </button>
        </div>
      )}
    </div>
  )
}

// ─── Table View ──────────────────────────────────────────────────────────────

interface TableViewProps {
  places: SavedPlace[]
  contributors: Contributor[]
  onDelete: (id: string) => void
  onExport: () => void
}

function TableView({ places, contributors, onDelete, onExport }: TableViewProps) {
  const [search,        setSearch]        = useState('')
  const [filterCat,     setFilterCat]     = useState('')
  const [filterArea,    setFilterArea]    = useState('')
  const [filterCountry, setFilterCountry] = useState('')
  const [filterType,    setFilterType]    = useState('')
  const [filterContrib, setFilterContrib] = useState('')

  const countries = [...new Set(places.map(p => p.country).filter(Boolean))].sort()
  const usedContribs = contributors.filter(c => places.some(p => p.contributorId === c.id))

  const filtered = places.filter(p => {
    if (filterCat     && p.category     !== filterCat)     return false
    if (filterArea    && p.area         !== filterArea)    return false
    if (filterCountry && p.country      !== filterCountry) return false
    if (filterType    && p.userType     !== filterType)    return false
    if (filterContrib && p.contributorId !== filterContrib) return false
    if (search) {
      const q = search.toLowerCase()
      return [p.name, p.recommendedBy, p.country, p.whyRecommend, p.memory, p.area, p.category, p.vibe.join(' '), p.goodFor.join(' ')]
        .some(f => f && f.toLowerCase().includes(q))
    }
    return true
  })

  const hasFilters = search || filterCat || filterArea || filterCountry || filterType || filterContrib

  return (
    <div>
      {/* Filter bar */}
      <div className="pc-filters">
        <input
          className="pc-search-input"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search places, people, notes…"
        />
        <select className="pc-filter-sel" value={filterCat} onChange={e => setFilterCat(e.target.value)}>
          <option value="">All Categories</option>
          {CATEGORIES.map(c => <option key={c}>{c}</option>)}
        </select>
        <select className="pc-filter-sel" value={filterArea} onChange={e => setFilterArea(e.target.value)}>
          <option value="">All Areas</option>
          {AREAS.map(a => <option key={a}>{a}</option>)}
        </select>
        <select className="pc-filter-sel" value={filterCountry} onChange={e => setFilterCountry(e.target.value)}>
          <option value="">All Countries</option>
          {countries.map(c => <option key={c}>{c}</option>)}
        </select>
        <select className="pc-filter-sel" value={filterType} onChange={e => setFilterType(e.target.value)}>
          <option value="">All User Types</option>
          {USER_TYPES.map(t => <option key={t}>{t}</option>)}
        </select>
        {usedContribs.length > 0 && (
          <select className="pc-filter-sel" value={filterContrib} onChange={e => setFilterContrib(e.target.value)}>
            <option value="">All Contributors</option>
            {usedContribs.map(c => (
              <option key={c.id} value={c.id}>{contributorLabel(c, contributors)}</option>
            ))}
          </select>
        )}
        {hasFilters && (
          <button className="pc-filter-clear" onClick={() => { setSearch(''); setFilterCat(''); setFilterArea(''); setFilterCountry(''); setFilterType(''); setFilterContrib('') }}>
            Clear
          </button>
        )}
        <span className="pc-filter-count">
          {filtered.length}{filtered.length !== places.length ? ` / ${places.length}` : ''} place{filtered.length !== 1 ? 's' : ''}
        </span>
        {places.length > 0 && (
          <button className="pc-btn-export" onClick={onExport} style={{ marginLeft: 'auto' }}>
            Export CSV
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="pc-card pc-empty-state">
          <p className="pc-empty-icon">🔍</p>
          <p className="pc-empty-title">{places.length === 0 ? 'No places saved yet' : 'No results'}</p>
          <p className="pc-empty-sub">{places.length === 0 ? 'Switch to Collect tab to add places.' : 'Try different filters or clear the search.'}</p>
        </div>
      ) : (
        <div className="pc-tbl-wrap">
          <table className="pc-tbl">
            <thead>
              <tr>
                <th className="pc-th pc-th-num">#</th>
                <th className="pc-th">Place</th>
                <th className="pc-th">Category</th>
                <th className="pc-th">Area</th>
                <th className="pc-th">Rating</th>
                <th className="pc-th">By</th>
                <th className="pc-th">Country</th>
                <th className="pc-th">Type</th>
                <th className="pc-th">Good For</th>
                <th className="pc-th">Vibe</th>
                <th className="pc-th pc-th-why">Why</th>
                <th className="pc-th"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p, i) => (
                <tr key={p.id} className="pc-tr">
                  <td className="pc-td pc-td-num">{i + 1}</td>
                  <td className="pc-td pc-td-name">
                    {p.mapsLink
                      ? <a href={p.mapsLink} target="_blank" rel="noopener noreferrer" className="pc-tbl-link">{p.name}</a>
                      : p.name
                    }
                  </td>
                  <td className="pc-td">{p.category}</td>
                  <td className="pc-td">{p.area}</td>
                  <td className="pc-td pc-td-stars">
                    {p.personalRating
                      ? <StarRating value={p.personalRating} onChange={() => {}} size="sm" readOnly />
                      : <span className="pc-td-empty">—</span>
                    }
                  </td>
                  <td className="pc-td">{p.recommendedBy || <span className="pc-td-empty">—</span>}</td>
                  <td className="pc-td">{p.country || <span className="pc-td-empty">—</span>}</td>
                  <td className="pc-td">{p.userType || <span className="pc-td-empty">—</span>}</td>
                  <td className="pc-td pc-td-tags">{p.goodFor.length ? p.goodFor.join(', ') : <span className="pc-td-empty">—</span>}</td>
                  <td className="pc-td pc-td-tags">{p.vibe.length    ? p.vibe.join(', ')    : <span className="pc-td-empty">—</span>}</td>
                  <td className="pc-td pc-td-why">{p.whyRecommend || <span className="pc-td-empty">—</span>}</td>
                  <td className="pc-td pc-td-action">
                    <button className="pc-btn-delete" onClick={() => onDelete(p.id)} title="Delete">×</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function PlaceCollector() {
  const [urlInput, setUrlInput]               = useState('')
  const [drafts, setDrafts]                   = useState<Draft[]>([])
  const [places, setPlaces]                   = useState<SavedPlace[]>([])
  const [contributors, setContributors]       = useState<Contributor[]>([])
  const [extracting, setExtracting]           = useState(false)
  const [bulkContribId, setBulkContribId]     = useState('')
  const [bulkFields, setBulkFields]           = useState({ recommendedBy: '', country: '', userType: '' })
  const [toast, setToast]                     = useState<{ msg: string; ok: boolean } | null>(null)
  const [view, setView]                       = useState<'collect' | 'table'>('collect')
  const [dbLoading, setDbLoading]             = useState(true)

  useEffect(() => {
    async function load() {
      const [{ data: placesData }, { data: contribData }] = await Promise.all([
        supabase.from('places').select('*').order('savedAt', { ascending: false }),
        supabase.from('contributors').select('*').order('createdAt', { ascending: true }),
      ])
      if (placesData) setPlaces(placesData.map(p => ({
        ...p,
        goodFor: Array.isArray(p.goodFor) ? p.goodFor : [],
        vibe:    Array.isArray(p.vibe)    ? p.vibe    : [],
      })))
      if (contribData) setContributors(contribData)
      setDbLoading(false)
    }
    load()
  }, [])

  function showToast(msg: string, ok = true) {
    setToast({ msg, ok })
    setTimeout(() => setToast(null), 2500)
  }

  // ── DB helpers ──

  async function addContributor(c: Contributor) {
    const { error } = await supabase.from('contributors').insert(c)
    if (error) { showToast('Save failed.', false); return }
    setContributors(prev => [...prev, c])
  }

  async function deleteContributor(id: string) {
    if (!confirm('Delete this contributor?')) return
    const { error } = await supabase.from('contributors').delete().eq('id', id)
    if (error) { showToast('Delete failed.', false); return }
    setContributors(prev => prev.filter(c => c.id !== id))
  }

  // ── Add empty draft (no URL) ──

  function handleAddEmpty() {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`
    setDrafts(prev => [{
      id, selected: true, loading: false,
      name: '', category: '', area: '', address: '',
      rating: '', reviewCount: '', lat: '', lng: '', mapsLink: '',
      ...EMPTY_INTERVIEW,
    }, ...prev])
  }

  // ── Extract ──

  async function handleExtract() {
    const urls = urlInput
      .split('\n')
      .map(s => s.trim())
      .filter(s => s.startsWith('http://') || s.startsWith('https://'))

    if (!urls.length) {
      showToast('Paste at least one Google Maps URL.', false)
      return
    }

    setExtracting(true)
    setUrlInput('')

    const stamps = urls.map((_, i) => `${Date.now()}-${i}-${Math.random().toString(36).slice(2)}`)

    const placeholders: Draft[] = urls.map((url, i) => ({
      id: stamps[i], selected: true, loading: true,
      name: 'Extracting…', category: '', area: '', address: '',
      rating: '', reviewCount: '', lat: '', lng: '', mapsLink: url,
      ...EMPTY_INTERVIEW,
    }))

    setDrafts(prev => [...placeholders, ...prev])
    setExtracting(false)

    await Promise.all(urls.map(async (url, i) => {
      const id = stamps[i]
      try {
        const data = await extractPlaceData(url)
        setDrafts(prev => prev.map(d => d.id === id ? { ...d, ...data, loading: false } : d))
      } catch {
        setDrafts(prev => prev.map(d =>
          d.id === id ? { ...d, name: '(Extraction failed)', loading: false } : d
        ))
      }
    }))

    showToast(`${urls.length} place${urls.length > 1 ? 's' : ''} extracted.`)
  }

  // ── Draft ops ──

  function updateDraft(id: string, updates: Partial<Draft>) {
    setDrafts(prev => prev.map(d => d.id === id ? { ...d, ...updates } : d))
  }

  function deleteDraft(id: string) {
    setDrafts(prev => prev.filter(d => d.id !== id))
  }

  function draftToSaved(draft: Draft, id: string): SavedPlace {
    return {
      name: draft.name, category: draft.category, area: draft.area,
      address: draft.address, rating: draft.rating, reviewCount: draft.reviewCount,
      lat: draft.lat, lng: draft.lng, mapsLink: draft.mapsLink,
      contributorId: draft.contributorId,
      recommendedBy: draft.recommendedBy, country: draft.country, userType: draft.userType,
      personalRating: draft.personalRating,
      whyRecommend: draft.whyRecommend, memory: draft.memory,
      goodFor: draft.goodFor, vibe: draft.vibe,
      id, savedAt: new Date().toISOString(),
    }
  }

  async function saveDraft(id: string) {
    const draft = drafts.find(d => d.id === id)
    if (!draft || draft.loading) { showToast('Still extracting…', false); return }
    if (!draft.name.trim())      { showToast('Place name is required.', false); return }
    const newPlace = draftToSaved(draft, `${Date.now()}-${Math.random().toString(36).slice(2)}`)
    const { error } = await supabase.from('places').insert(newPlace)
    if (error) { showToast('Save failed.', false); return }
    setPlaces(prev => [newPlace, ...prev])
    setDrafts(prev => prev.filter(d => d.id !== id))
    showToast('Saved!')
  }

  async function saveSelected() {
    const ready = drafts.filter(d => d.selected && !d.loading && d.name.trim())
    if (!ready.length) { showToast('No ready drafts selected.', false); return }
    const now = Date.now()
    const entries = ready.map((d, i) => draftToSaved(d, `${now + i}`))
    const { error } = await supabase.from('places').insert(entries)
    if (error) { showToast('Save failed.', false); return }
    setPlaces(prev => [...entries, ...prev])
    const ids = new Set(ready.map(d => d.id))
    setDrafts(prev => prev.filter(d => !ids.has(d.id)))
    showToast(`${entries.length} place${entries.length > 1 ? 's' : ''} saved!`)
  }

  // ── Bulk apply ──

  function applyBulkFields() {
    const updates: Partial<InterviewData> = {}
    if (bulkContribId)                updates.contributorId = bulkContribId
    if (bulkFields.recommendedBy.trim()) updates.recommendedBy = bulkFields.recommendedBy
    if (bulkFields.country.trim())       updates.country = bulkFields.country
    if (bulkFields.userType)             updates.userType = bulkFields.userType

    if (!Object.keys(updates).length) { showToast('Select a contributor or fill in a field.', false); return }

    const count = drafts.filter(d => d.selected).length
    if (!count) { showToast('Select at least one draft.', false); return }

    setDrafts(prev => prev.map(d => d.selected ? { ...d, ...updates } : d))
    showToast(`Applied to ${count} draft${count !== 1 ? 's' : ''}.`)
  }

  // ── Selection ──

  function toggleSelectAll() {
    const all = drafts.every(d => d.selected)
    setDrafts(prev => prev.map(d => ({ ...d, selected: !all })))
  }

  // ── Export ──

  function handleExport() {
    if (!places.length) return
    const blob = new Blob(['﻿' + toCSV(places)], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `melbourne-places-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(a); a.click(); document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  // ── Delete saved ──

  async function deletePlace(id: string) {
    if (!confirm('Delete this saved place?')) return
    const { error } = await supabase.from('places').delete().eq('id', id)
    if (error) { showToast('Delete failed.', false); return }
    setPlaces(prev => prev.filter(p => p.id !== id))
  }

  const selectedCount = drafts.filter(d => d.selected).length
  const allSelected   = drafts.length > 0 && drafts.every(d => d.selected)

  return (
    <>
      <style>{CSS}</style>
      <main className="pc-main">

        <header className="pc-header">
          <span className="pc-eyebrow">Melbourne After Class</span>
          <h1 className="pc-title">Place Collector</h1>
          <div className="pc-header-stats">
            {drafts.length > 0 && (
              <span className="pc-badge pc-badge-draft">
                {drafts.length} draft{drafts.length !== 1 ? 's' : ''}
              </span>
            )}
            <span className="pc-badge pc-badge-saved">{places.length} saved</span>
          </div>
        </header>

        {toast && (
          <div className={`pc-toast ${toast.ok ? 'pc-toast-ok' : 'pc-toast-err'}`}>
            {toast.msg}
          </div>
        )}

        {dbLoading && (
          <p className="pc-loading" style={{ textAlign: 'center', padding: '40px 0' }}>Loading…</p>
        )}

        {/* Tab switcher */}
        <div className="pc-tabs">
          <button
            className={`pc-tab${view === 'collect' ? ' pc-tab-active' : ''}`}
            onClick={() => setView('collect')}
          >
            Collect
          </button>
          <button
            className={`pc-tab${view === 'table' ? ' pc-tab-active' : ''}`}
            onClick={() => setView('table')}
          >
            Table View {places.length > 0 && `(${places.length})`}
          </button>
        </div>

        {view === 'table' ? (
          <TableView places={places} contributors={contributors} onDelete={deletePlace} onExport={handleExport} />
        ) : (

        <div className="pc-grid">

          {/* ── INPUT: 追加ボタン + URL入力（モバイルで最上部） ── */}
          <div className="pc-col-input">
            <div className="pc-card">
              <button className="pc-btn-add-place" onClick={handleAddEmpty}>
                + Add Place
              </button>

              <div className="pc-url-section">
                <p className="pc-url-label">Or paste Google Maps link</p>
                <textarea
                  className="pc-textarea"
                  rows={3}
                  placeholder={"https://maps.app.goo.gl/…"}
                  value={urlInput}
                  onChange={e => setUrlInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleExtract() }}
                />
                <button
                  className="pc-btn-extract"
                  onClick={handleExtract}
                  disabled={extracting || !urlInput.trim()}
                >
                  {extracting ? 'Extracting…' : 'Extract Place Data'}
                </button>
              </div>
            </div>
          </div>

          {/* ── SECONDARY: Bulk Apply + Contributors（モバイルで最下部） ── */}
          <div className="pc-col-secondary">
            {drafts.length > 0 && (
              <div className="pc-card">
                <div className="pc-bulk-header">
                  <p className="pc-card-title" style={{ marginBottom: 0 }}>Bulk Apply</p>
                  <label className="pc-checkbox-wrap">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleSelectAll}
                      className="pc-checkbox"
                    />
                    All ({selectedCount}/{drafts.length})
                  </label>
                </div>

                <div className="pc-field" style={{ marginTop: '14px' }}>
                  <label className="pc-label">Contributor</label>
                  <ContributorPicker
                    contributors={contributors}
                    value={bulkContribId}
                    onChange={(id, c) => {
                      setBulkContribId(id)
                      if (c) setBulkFields({ recommendedBy: c.name, country: c.country, userType: c.userType })
                    }}
                    onAdd={addContributor}
                  />
                </div>

                <p className="pc-section-label">
                  Or fill manually → apply to {selectedCount > 0 ? selectedCount : '—'} selected
                </p>

                <div className="pc-field">
                  <label className="pc-label">Recommended By</label>
                  <input
                    className="pc-input"
                    value={bulkFields.recommendedBy}
                    onChange={e => setBulkFields(p => ({ ...p, recommendedBy: e.target.value }))}
                    placeholder="Name"
                  />
                </div>
                <div className="pc-row-2">
                  <div className="pc-field">
                    <label className="pc-label">Country</label>
                    <input
                      className="pc-input"
                      value={bulkFields.country}
                      onChange={e => setBulkFields(p => ({ ...p, country: e.target.value }))}
                      placeholder="e.g. Japan"
                    />
                  </div>
                  <div className="pc-field">
                    <label className="pc-label">User Type</label>
                    <select
                      className="pc-select"
                      value={bulkFields.userType}
                      onChange={e => setBulkFields(p => ({ ...p, userType: e.target.value }))}
                    >
                      <option value="">Select…</option>
                      {USER_TYPES.map(t => <option key={t}>{t}</option>)}
                    </select>
                  </div>
                </div>

                <button className="pc-btn-apply" onClick={applyBulkFields}>
                  Apply to {selectedCount > 0 ? selectedCount : '—'} Draft{selectedCount !== 1 ? 's' : ''}
                </button>

                {selectedCount > 0 && (
                  <button className="pc-btn-save-all" onClick={saveSelected}>
                    Save {selectedCount} Selected
                  </button>
                )}
              </div>
            )}

            {/* Contributors card */}
            <div className="pc-card">
              <p className="pc-card-title">Contributors</p>
              {contributors.length === 0 ? (
                <p className="pc-hint" style={{ textAlign: 'left', marginTop: 0 }}>No contributors yet. Create one via + New in a draft or bulk apply.</p>
              ) : (
                <div className="pc-contrib-list">
                  {contributors.map(c => (
                    <div key={c.id} className="pc-contrib-item">
                      <div className="pc-contrib-body">
                        <p className="pc-contrib-name">{c.name}</p>
                        <p className="pc-contrib-meta">
                          {[c.country, c.userType, c.notes].filter(Boolean).join(' · ')}
                        </p>
                      </div>
                      <button className="pc-btn-del-contrib" onClick={() => deleteContributor(c.id)} title="Delete">×</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* ── CENTER: draft cards ── */}
          <div className="pc-col-center">
            {drafts.length === 0 ? (
              <div className="pc-card pc-empty-state">
                <p className="pc-empty-icon">📍</p>
                <p className="pc-empty-title">No drafts yet</p>
                <p className="pc-empty-sub">
                  Paste one or more Google Maps links above,<br />
                  then tap <strong>Extract Place Data</strong>.
                </p>
              </div>
            ) : (
              <>
                {/* Completion counter */}
                {(() => {
                  const named = drafts.filter(d => !d.loading && d.name.trim()).length
                  const total = drafts.length
                  const pct   = total > 0 ? Math.round((named / total) * 100) : 0
                  return (
                    <div className="pc-progress-bar">
                      <p className="pc-progress-text">
                        Drafts named: <strong>{named} / {total}</strong>
                      </p>
                      <div className="pc-progress-track">
                        <div className="pc-progress-fill" style={{ width: `${pct}%` }} />
                      </div>
                      <p className="pc-progress-text" style={{ color: pct === 100 ? 'var(--gold)' : undefined }}>
                        {pct === 100 ? 'All named ✓' : `${total - named} remaining`}
                      </p>
                    </div>
                  )
                })()}

                <div className="pc-draft-list">
                  {drafts.map((draft, idx) => (
                    <DraftCard
                      key={draft.id}
                      draft={draft}
                      draftNumber={idx + 1}
                      contributors={contributors}
                      onChange={updates => updateDraft(draft.id, updates)}
                      onSave={() => saveDraft(draft.id)}
                      onDelete={() => deleteDraft(draft.id)}
                      onAddContributor={addContributor}
                    />
                  ))}
                </div>
              </>
            )}
          </div>

          {/* ── RIGHT: saved places ── */}
          <div className="pc-card pc-col-right">
            <div className="pc-table-header">
              <p className="pc-card-title">Saved Places</p>
              {places.length > 0 && (
                <button className="pc-btn-export" onClick={handleExport}>
                  Export CSV
                </button>
              )}
            </div>

            {places.length === 0 ? (
              <p className="pc-empty">No places saved yet.</p>
            ) : (
              <div>
                {places.map((p, i) => (
                  <div
                    key={p.id}
                    className={`pc-saved-item${i % 2 === 0 ? ' pc-saved-item-alt' : ''}`}
                  >
                    <div className="pc-saved-body">
                      <p className="pc-saved-name">{p.name}</p>
                      <p className="pc-saved-meta">
                        {[p.category, p.area, p.rating && `★ ${p.rating}`, p.country].filter(Boolean).join(' · ')}
                      </p>
                      {p.personalRating && (
                        <div style={{ marginBottom: '2px' }}>
                          <StarRating value={p.personalRating} onChange={() => {}} size="sm" readOnly />
                        </div>
                      )}
                      {p.recommendedBy && (
                        <p className="pc-saved-by">by {p.recommendedBy}</p>
                      )}
                      {p.mapsLink && (
                        <a href={p.mapsLink} target="_blank" rel="noopener noreferrer" className="pc-saved-link">
                          Open Map →
                        </a>
                      )}
                    </div>
                    <button className="pc-btn-delete" onClick={() => deletePlace(p.id)} title="Delete">×</button>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

        )} {/* end view === 'table' ternary */}

      </main>
    </>
  )
}
