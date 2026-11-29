/* =========================================================================
   FRIENDLY FOOD — 4,000 Recipe Cookbook
   Data-driven recipe browser. No sign up, no login, no payment.
   ========================================================================= */

'use strict';

/* -------------------------------------------------------------------------
   1. CATEGORIES (all 30 requested)
------------------------------------------------------------------------- */
const CATEGORIES = [
  { id:'north-indian-veg', name:'North Indian Vegetarian', emoji:'🥘' },
  { id:'south-indian-veg', name:'South Indian Vegetarian', emoji:'🥥' },
  { id:'telangana',        name:'Telangana Special',       emoji:'🌶️' },
  { id:'andhra',           name:'Andhra Pradesh Special',  emoji:'🌶️' },
  { id:'breakfast',        name:'Indian Breakfast',        emoji:'🍳' },
  { id:'lunch',            name:'Indian Lunch',            emoji:'🍱' },
  { id:'dinner',           name:'Indian Dinner',           emoji:'🍽️' },
  { id:'rice',             name:'Rice Recipes',            emoji:'🍚' },
  { id:'biryani',          name:'Biryani Recipes',         emoji:'🍛' },
  { id:'chicken',          name:'Chicken Recipes',         emoji:'🍗' },
  { id:'mutton',           name:'Mutton Recipes',          emoji:'🥩' },
  { id:'fish',             name:'Fish Recipes',            emoji:'🐟' },
  { id:'seafood',          name:'Prawn & Seafood',         emoji:'🦐' },
  { id:'egg',              name:'Egg Recipes',             emoji:'🥚' },
  { id:'chinese',          name:'Chinese Recipes',         emoji:'🥢' },
  { id:'indo-chinese',     name:'Indo-Chinese Recipes',    emoji:'🥡' },
  { id:'street-food',      name:'Street Food',             emoji:'🌯' },
  { id:'snacks',           name:'Snacks & Starters',       emoji:'🍟' },
  { id:'veg-curries',      name:'Vegetarian Curries',      emoji:'🍲' },
  { id:'dal',              name:'Dal Recipes',             emoji:'🫘' },
  { id:'paneer',           name:'Paneer Recipes',          emoji:'🧀' },
  { id:'breads',           name:'Roti, Naan & Paratha',    emoji:'🫓' },
  { id:'italian',          name:'Italian Recipes',         emoji:'🍝' },
  { id:'mexican',          name:'Mexican Recipes',         emoji:'🌮' },
  { id:'thai',             name:'Thai Recipes',            emoji:'🍜' },
  { id:'continental',      name:'Continental Recipes',     emoji:'🍴' },
  { id:'bakery',           name:'Cakes & Bakery',          emoji:'🍰' },
  { id:'indian-sweets',    name:'Indian Sweets',           emoji:'🍬' },
  { id:'desserts',         name:'Desserts',                emoji:'🍮' },
  { id:'drinks',           name:'Drinks & Juices',         emoji:'🥤' }
];

const CAT_BY_ID = new Map(CATEGORIES.map(c => [c.id, c]));

/* -------------------------------------------------------------------------
   2. DATA FILES — add more files here as batches are written
------------------------------------------------------------------------- */
const DATA_FILES = [
  'data/recipes-001-500.json',
  'data/recipes-501-1000.json',
  'data/recipes-1001-1500.json',
  'data/recipes-1501-2000.json',
  'data/recipes-2001-2500.json',
  'data/recipes-2501-3000.json',
  'data/recipes-3001-3500.json',
  'data/recipes-3501-4000.json'
];

const PAGE_SIZE = 24;
const FAV_KEY = 'ff_favourites_v1';

/* -------------------------------------------------------------------------
   3. STATE
------------------------------------------------------------------------- */
const state = {
  recipes: [],
  byId: new Map(),
  loaded: false,
  view: 'home',
  query: '',
  category: 'all',
  diet: 'all',
  sort: 'id',
  visible: PAGE_SIZE,
  favourites: new Set(readFavourites())
};

/* -------------------------------------------------------------------------
   4. SMALL UTILITIES
------------------------------------------------------------------------- */
const $  = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/** Escape anything that goes into innerHTML. */
function esc(value){
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Deterministic pastel gradient for the placeholder tile. */
function gradientFor(seed){
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  const hue = hash % 360;
  return `linear-gradient(135deg, hsl(${hue} 78% 88%), hsl(${(hue + 38) % 360} 74% 78%))`;
}

/** Category emoji or a neutral fallback. */
function emojiFor(catId){
  return CAT_BY_ID.get(catId)?.emoji || '🍽️';
}

function categoryName(catId){
  return CAT_BY_ID.get(catId)?.name || 'Recipe';
}

/** Split "Paneer – 300 g" into [name, qty]. Accepts – or -. */
function splitIngredient(line){
  const match = String(line).match(/^(.*?)\s*[–—-]\s*(.+)$/);
  if (!match) return [String(line), ''];
  return [match[1].trim(), match[2].trim()];
}

/* -------------------------------------------------------------------------
   5. FAVOURITES
------------------------------------------------------------------------- */
function readFavourites(){
  try{
    const raw = localStorage.getItem(FAV_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(n => Number.isInteger(n)) : [];
  }catch{
    return [];
  }
}

function saveFavourites(){
  try{
    localStorage.setItem(FAV_KEY, JSON.stringify([...state.favourites]));
  }catch{
    /* storage full or blocked — favourites are non-critical */
  }
  updateFavCounters();
}

function toggleFavourite(id){
  if (state.favourites.has(id)) state.favourites.delete(id);
  else state.favourites.add(id);
  saveFavourites();
  refreshFavouriteButtons();
  if (state.view === 'favs') renderFavourites();
}

function updateFavCounters(){
  const n = state.favourites.size;
  const badge = $('#favCount');
  badge.textContent = n;
  badge.hidden = n === 0;
}

function refreshFavouriteButtons(){
  $$('[data-fav]').forEach(btn => {
    const on = state.favourites.has(Number(btn.dataset.fav));
    btn.classList.toggle('on', on);
    btn.setAttribute('aria-pressed', String(on));
    btn.setAttribute('aria-label', on ? 'Remove from favourites' : 'Add to favourites');
    btn.textContent = on ? '♥' : '♡';
  });
}

/* -------------------------------------------------------------------------
   6. DATA LOADING
------------------------------------------------------------------------- */
async function loadRecipes(){
  showMenuLoading();

  const results = await Promise.allSettled(
    DATA_FILES.map(file =>
      fetch(file, { cache: 'no-cache' }).then(res => {
        if (!res.ok) throw new Error(`${file} → HTTP ${res.status}`);
        return res.json();
      })
    )
  );

  const all = [];
  results.forEach((result, index) => {
    if (result.status === 'fulfilled' && Array.isArray(result.value)){
      all.push(...result.value);
    } else if (result.status === 'rejected'){
      // Missing batch files are expected while the cookbook is being written.
      console.info(`[Friendly Food] Skipped ${DATA_FILES[index]}: ${result.reason?.message ?? 'unavailable'}`);
    }
  });

  // Defensive: drop malformed records, de-duplicate by id, sort by id.
  const seen = new Set();
  const clean = [];

  for (const recipe of all){
    if (!recipe || typeof recipe !== 'object') continue;
    if (!Number.isInteger(recipe.id) || seen.has(recipe.id)) continue;
    if (!recipe.name || !Array.isArray(recipe.ingredients) || !Array.isArray(recipe.steps)) continue;

    seen.add(recipe.id);
    clean.push({
      id: recipe.id,
      name: String(recipe.name),
      category: CAT_BY_ID.has(recipe.category) ? recipe.category : 'veg-curries',
      diet: recipe.diet === 'nonveg' ? 'nonveg' : 'veg',
      prep: String(recipe.prep ?? '—'),
      cook: String(recipe.cook ?? '—'),
      serves: String(recipe.serves ?? '—'),
      image: typeof recipe.image === 'string' && recipe.image ? recipe.image : null,
      popular: recipe.popular === true,
      ingredients: recipe.ingredients.map(String),
      steps: recipe.steps.map(String),
      tips: Array.isArray(recipe.tips) ? recipe.tips.map(String) : [],
      subs: Array.isArray(recipe.subs) ? recipe.subs.map(String) : []
    });
  }

  clean.sort((a, b) => a.id - b.id);

  state.recipes = clean;
  state.byId = new Map(clean.map(r => [r.id, r]));
  state.loaded = true;

  renderCounters();
  renderCategories();
  renderPopular();
  renderRecent();
  renderChipBar();
  renderMenu();
  updateFavCounters();

  handleDeepLink();
}

/* -------------------------------------------------------------------------
   7. CARD RENDERING
------------------------------------------------------------------------- */
function mediaHTML(recipe, className){
  if (recipe.image){
    return `<img src="${esc(recipe.image)}" alt="${esc(recipe.name)}"
              loading="lazy" decoding="async"
              onerror="this.replaceWith(Object.assign(document.createElement('span'),
                {className:'ph', textContent:'${emojiFor(recipe.category)}'}))" />`;
  }
  return `<span class="ph" style="background:${gradientFor(recipe.category + recipe.name)}"
            aria-hidden="true">${emojiFor(recipe.category)}</span>`;
}

function cardHTML(recipe){
  const isFav = state.favourites.has(recipe.id);
  return `
    <article class="recipe-card">
      <div class="card-media">
        <button class="fav-btn ${isFav ? 'on' : ''}" type="button"
                data-fav="${recipe.id}"
                aria-pressed="${isFav}"
                aria-label="${isFav ? 'Remove from favourites' : 'Add to favourites'}">
          ${isFav ? '♥' : '♡'}
        </button>
        ${mediaHTML(recipe)}
      </div>
      <div class="card-body">
        <span class="tag ${recipe.diet}">${esc(categoryName(recipe.category))}</span>
        <h3>${esc(recipe.name)}</h3>
        <p class="recipe-meta">
          <span>Prep <b>${esc(recipe.prep)}</b></span>
          <span>Cook <b>${esc(recipe.cook)}</b></span>
          <span>Serves <b>${esc(recipe.serves)}</b></span>
        </p>
        <button class="btn-more" type="button" data-recipe="${recipe.id}">
          Read more
        </button>
      </div>
    </article>`;
}

function renderGrid(target, list){
  if (!list.length){
    target.innerHTML = `
      <div class="empty">
        <h3>Nothing here yet</h3>
        <p>No recipes match this selection.</p>
      </div>`;
    return;
  }
  target.innerHTML = list.map(cardHTML).join('');
  refreshFavouriteButtons();
}

/* -------------------------------------------------------------------------
   8. HOME RENDERS
------------------------------------------------------------------------- */
function renderCounters(){
  const total = state.recipes.length;
  const veg = state.recipes.filter(r => r.diet === 'veg').length;
  const nonveg = total - veg;

  $('#counters').innerHTML = `
    <div class="counter"><b>${total.toLocaleString()}</b><span>Total recipes</span></div>
    <div class="counter"><b>${veg.toLocaleString()}</b><span>Vegetarian</span></div>
    <div class="counter"><b>${nonveg.toLocaleString()}</b><span>Non-vegetarian</span></div>`;
}

function renderCategories(){
  const grid = $('#catGrid');
  grid.innerHTML = CATEGORIES.map(cat => {
    const count = state.recipes.filter(r => r.category === cat.id).length;
    return `
      <button class="cat-card" type="button" data-category="${cat.id}">
        <b><span class="cat-emoji" aria-hidden="true">${cat.emoji}</span>${esc(cat.name)}</b>
        <span>${count} recipe${count === 1 ? '' : 's'}</span>
      </button>`;
  }).join('');
}

function renderPopular(){
  const popular = state.recipes.filter(r => r.popular).slice(0, 8);
  const fallback = state.recipes.slice(0, 8);
  renderGrid($('#popularGrid'), popular.length ? popular : fallback);
}

function renderRecent(){
  const recent = [...state.recipes].sort((a, b) => b.id - a.id).slice(0, 8);
  renderGrid($('#recentGrid'), recent);
}

/* -------------------------------------------------------------------------
   9. MENU FILTERING
------------------------------------------------------------------------- */
function matchesQuery(recipe, query){
  if (!query) return true;
  const haystack = [
    recipe.name,
    categoryName(recipe.category),
    ...recipe.ingredients,
    ...recipe.tips
  ].join(' ').toLowerCase();
  return haystack.includes(query);
}

function filteredRecipes(){
  const query = state.query.trim().toLowerCase();

  let list = state.recipes.filter(recipe => {
    if (state.category !== 'all' && recipe.category !== state.category) return false;
    if (state.diet !== 'all' && recipe.diet !== state.diet) return false;
    return matchesQuery(recipe, query);
  });

  if (state.sort === 'az') list.sort((a, b) => a.name.localeCompare(b.name));
  else if (state.sort === 'za') list.sort((a, b) => b.name.localeCompare(a.name));
  else list.sort((a, b) => a.id - b.id);

  return list;
}

function renderChipBar(){
  const bar = $('#chipBar');
  const allActive = state.category === 'all' ? 'active' : '';
  const allBtn = `<button class="chip ${allActive}" type="button" data-category="all">All recipes</button>`;

  const rest = CATEGORIES.map(cat => {
    const count = state.recipes.filter(r => r.category === cat.id).length;
    const active = state.category === cat.id ? 'active' : '';
    return `<button class="chip ${active}" type="button" data-category="${cat.id}">
              ${esc(cat.name)} (${count})
            </button>`;
  }).join('');

  bar.innerHTML = allBtn + rest;
}

function showMenuLoading(){
  $('#menuResults').innerHTML = `
    <div class="loading">
      <div class="spinner" aria-hidden="true"></div>
      <p>Loading recipes…</p>
    </div>`;
  $('#menuCount').textContent = 'Loading recipes…';
  $('#loadMore').hidden = true;
}

function renderMenu(){
  if (!state.loaded){
    showMenuLoading();
    return;
  }

  const list = filteredRecipes();
  const shown = list.slice(0, state.visible);
  const isFiltered =
    state.query.trim() !== '' || state.category !== 'all' || state.diet !== 'all';

  /* Headline count */
  const bits = [];
  if (state.query.trim()) bits.push(`for “${state.query.trim()}”`);
  if (state.category !== 'all') bits.push(`in ${categoryName(state.category)}`);
  if (state.diet !== 'all') bits.push(state.diet === 'veg' ? '· vegetarian' : '· non-vegetarian');

  $('#menuCount').textContent = list.length
    ? `${list.length.toLocaleString()} recipe${list.length === 1 ? '' : 's'} found ${bits.join(' ')}`.trim()
    : 'No recipes matched your search.';

  /* Empty state */
  if (!list.length){
    $('#menuResults').innerHTML = `
      <div class="empty">
        <h3>No recipes found</h3>
        <p>Try a different word, or clear the filters and browse everything.</p>
        <button class="btn" type="button" id="resetFilters">Reset search &amp; filters</button>
      </div>`;
    $('#loadMore').hidden = true;
    return;
  }

  /* Filtered → flat grid. Unfiltered → grouped by category. */
  if (isFiltered){
    $('#menuResults').innerHTML = `<div class="recipes">${shown.map(cardHTML).join('')}</div>`;
  } else {
    const groups = new Map();
    shown.forEach(recipe => {
      if (!groups.has(recipe.category)) groups.set(recipe.category, []);
      groups.get(recipe.category).push(recipe);
    });

    $('#menuResults').innerHTML = Array.from(groups.entries()).map(([catId, items]) => `
      <section class="group">
        <div class="group-head">
          <h2>${esc(categoryName(catId))}</h2>
          <span>${items.length} shown</span>
        </div>
        <div class="recipes">${items.map(cardHTML).join('')}</div>
      </section>`).join('');
  }

  $('#loadMore').hidden = shown.length >= list.length;
  $('#loadMore').textContent = `Load more recipes (${Math.max(0, list.length - shown.length).toLocaleString()} left)`;

  refreshFavouriteButtons();
}

/* -------------------------------------------------------------------------
   10. FAVOURITES VIEW
------------------------------------------------------------------------- */
function renderFavourites(){
  const box = $('#favResults');
  const list = state.recipes.filter(r => state.favourites.has(r.id));

  $('#favCountText').textContent = list.length
    ? `${list.length} recipe${list.length === 1 ? '' : 's'} saved on this device.`
    : 'Saved on this device only. No account needed.';

  if (!list.length){
    box.innerHTML = `
      <div class="empty">
        <h3>No favourites yet</h3>
        <p>Tap the heart on any recipe card to save it here.</p>
        <button class="btn" type="button" data-view="menu">Browse recipes</button>
      </div>`;
    return;
  }

  box.innerHTML = `<div class="recipes">${list.map(cardHTML).join('')}</div>`;
  refreshFavouriteButtons();
}

/* -------------------------------------------------------------------------
   11. RECIPE MODAL
------------------------------------------------------------------------- */
let lastFocused = null;

function relatedRecipes(recipe){
  return state.recipes
    .filter(r => r.category === recipe.category && r.id !== recipe.id)
    .slice(0, 4);
}

function openRecipe(id){
  const recipe = state.byId.get(Number(id));
  if (!recipe) return;

  lastFocused = document.activeElement;
  const isFav = state.favourites.has(recipe.id);

  const ingredients = recipe.ingredients.map(line => {
    const [name, qty] = splitIngredient(line);
    return `<li><span>${esc(name)}</span><span class="qty">${esc(qty)}</span></li>`;
  }).join('');

  const steps = recipe.steps.map(step => `<li>${esc(step)}</li>`).join('');

  const tips = recipe.tips.length
    ? `<div class="note-box"><strong>Cooking tips</strong><ul>${recipe.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>`
    : '';

  const subs = recipe.subs.length
    ? `<div class="note-box" style="background:#fdeee4;color:#8a3b0d">
         <strong>Substitutions</strong>
         <ul>${recipe.subs.map(s => `<li>${esc(s)}</li>`).join('')}</ul>
       </div>`
    : '';

  const related = relatedRecipes(recipe);

  $('#modalBody').innerHTML = `
    <span class="tag ${recipe.diet}">${esc(categoryName(recipe.category))} · ${recipe.diet === 'veg' ? 'Vegetarian' : 'Non-vegetarian'}</span>
    <h2 id="modalTitle">${esc(recipe.name)}</h2>

    <div class="modal-hero">${mediaHTML(recipe)}</div>

    <div class="modal-timing">
      <span class="timing-pill">Preparation<b>${esc(recipe.prep)}</b></span>
      <span class="timing-pill">Cooking<b>${esc(recipe.cook)}</b></span>
      <span class="timing-pill">Servings<b>${esc(recipe.serves)}</b></span>
    </div>

    <div class="modal-actions">
      <button class="act-btn ${isFav ? 'on' : ''}" type="button"
              data-fav="${recipe.id}" aria-pressed="${isFav}">
        ${isFav ? '♥ Saved' : '♡ Save'}
      </button>
      <button class="act-btn" type="button" data-print="${recipe.id}">Print</button>
      <button class="act-btn" type="button" data-share="${recipe.id}">Share</button>
    </div>

    <h4>Ingredients</h4>
    <ul class="ing-list">${ingredients}</ul>

    <h4>Method</h4>
    <ol class="step-list">${steps}</ol>

    ${tips}
    ${subs}

    ${related.length ? `
      <h4>Related recipes</h4>
      <div class="related">
        ${related.map(r => `
          <button type="button" data-recipe="${r.id}">
            <b>${esc(r.name)}</b>
            <span>${esc(r.prep)} prep</span>
          </button>`).join('')}
      </div>` : ''}
  `;

  $('#modal').classList.add('open');
  document.body.style.overflow = 'hidden';
  history.replaceState(null, '', `#recipe-${recipe.id}`);
  $('#modalClose').focus();
  refreshFavouriteButtons();
}

function closeModal(){
  $('#modal').classList.remove('open');
  document.body.style.overflow = '';
  history.replaceState(null, '', location.pathname + location.search);
  if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
}

function printRecipe(){
  window.print();
}

async function shareRecipe(id){
  const recipe = state.byId.get(id);
  if (!recipe) return;

  const url = `${location.origin}${location.pathname}#recipe-${id}`;
  const payload = {
    title: `${recipe.name} — Friendly Food`,
    text: `${recipe.name}: ${recipe.prep} prep, ${recipe.cook} cook, serves ${recipe.serves}.`,
    url
  };

  if (navigator.share){
    try{ await navigator.share(payload); return; }
    catch{ /* user cancelled — fall through to clipboard */ }
  }

  try{
    await navigator.clipboard.writeText(url);
    toast('Link copied to clipboard');
  }catch{
    toast('Copy this link: ' + url);
  }
}

let toastTimer;
function toast(message){
  let el = $('#ffToast');
  if (!el){
    el = document.createElement('div');
    el.id = 'ffToast';
    el.style.cssText = `
      position:fixed;left:50%;bottom:24px;transform:translateX(-50%);
      background:#22190f;color:#fff;padding:11px 20px;border-radius:999px;
      font-size:.84rem;font-weight:700;z-index:200;max-width:90vw;
      box-shadow:0 6px 24px rgba(0,0,0,.28);`;
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.style.opacity = '1';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.style.opacity = '0'; }, 2600);
}

/* -------------------------------------------------------------------------
   12. VIEW SWITCHING
------------------------------------------------------------------------- */
function setView(view){
  if (!['home', 'menu', 'favs'].includes(view)) view = 'home';
  state.view = view;

  $('#view-home').hidden = view !== 'home';
  $('#view-menu').hidden = view !== 'menu';
  $('#view-favs').hidden = view !== 'favs';

  $$('.nav-btn[data-view]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.view === view);
  });

  if (view === 'menu') renderMenu();
  if (view === 'favs') renderFavourites();

  window.scrollTo({ top: 0, behavior: 'auto' });
}

/* -------------------------------------------------------------------------
   13. SEARCH SYNC
------------------------------------------------------------------------- */
function syncInputs(){
  const home = $('#homeSearchInput');
  const menu = $('#menuSearchInput');
  if (home.value !== state.query) home.value = state.query;
  if (menu.value !== state.query) menu.value = state.query;

  const hasQuery = state.query.length > 0;
  $('#homeClear').classList.toggle('show', hasQuery);
  $('#menuClear').classList.toggle('show', hasQuery);
}

function applyQuery(value){
  state.query = value;
  state.visible = PAGE_SIZE;
  syncInputs();

  if (state.view !== 'menu') setView('menu');
  renderMenu();
}

function resetFilters(){
  state.query = '';
  state.category = 'all';
  state.diet = 'all';
  state.sort = 'id';
  state.visible = PAGE_SIZE;

  syncInputs();
  renderChipBar();
  renderMenu();
  $$('#dietBar .chip').forEach(c => c.classList.toggle('active', c.dataset.diet === 'all'));
  $('#sortSelect').value = 'id';
}

/* -------------------------------------------------------------------------
   14. DEEP LINK (#recipe-12)
------------------------------------------------------------------------- */
function handleDeepLink(){
  const match = location.hash.match(/^#recipe-(\d+)$/);
  if (!match) return;
  const id = Number(match[1]);
  if (state.byId.has(id)) openRecipe(id);
}

/* -------------------------------------------------------------------------
   15. EVENTS
------------------------------------------------------------------------- */
document.addEventListener('click', event => {

  /* — navigation — */
  const nav = event.target.closest('[data-view]');
  if (nav){
    event.preventDefault();
    setView(nav.dataset.view);
    return;
  }

  /* — category card (home) — */
  const catCard = event.target.closest('.cat-card');
  if (catCard){
    state.category = catCard.dataset.category;
    state.query = '';
    state.visible = PAGE_SIZE;
    syncInputs();
    renderChipBar();
    setView('menu');
    renderMenu();
    return;
  }

  /* — category chip — */
  const catChip = event.target.closest('.chip[data-category]');
  if (catChip){
    state.category = catChip.dataset.category;
    state.visible = PAGE_SIZE;
    renderChipBar();
    renderMenu();
    return;
  }

  /* — diet chip — */
  const dietChip = event.target.closest('.chip[data-diet]');
  if (dietChip){
    state.diet = dietChip.dataset.diet;
    state.visible = PAGE_SIZE;
    $$('#dietBar .chip').forEach(c => c.classList.toggle('active', c === dietChip));
    renderMenu();
    return;
  }

  /* — favourite toggle — */
  const favBtn = event.target.closest('[data-fav]');
  if (favBtn){
    toggleFavourite(Number(favBtn.dataset.fav));
    return;
  }

  /* — read more / related — */
  const openBtn = event.target.closest('[data-recipe]');
  if (openBtn){
    openRecipe(Number(openBtn.dataset.recipe));
    return;
  }

  /* — print / share — */
  const printBtn = event.target.closest('[data-print]');
  if (printBtn){ printRecipe(); return; }

  const shareBtn = event.target.closest('[data-share]');
  if (shareBtn){ shareRecipe(Number(shareBtn.dataset.share)); return; }

  /* — reset — */
  if (event.target.closest('#resetFilters')){
    resetFilters();
    return;
  }

  /* — header search — */
  if (event.target.closest('#headerSearch')){
    setView('menu');
    const input = $('#menuSearchInput');
    input.focus();
    input.scrollIntoView({ block: 'center', behavior: 'smooth' });
    return;
  }

  /* — clear buttons — */
  if (event.target.closest('#homeClear') || event.target.closest('#menuClear')){
    state.query = '';
    state.visible = PAGE_SIZE;
    syncInputs();
    renderMenu();
    return;
  }

  /* — modal close — */
  if (event.target.id === 'modalClose' || event.target.id === 'modal'){
    closeModal();
    return;
  }
});

/* — forms — */
$('#homeSearchForm').addEventListener('submit', e => {
  e.preventDefault();
  applyQuery($('#homeSearchInput').value);
});

$('#menuSearchForm').addEventListener('submit', e => {
  e.preventDefault();
  applyQuery($('#menuSearchInput').value);
});

/* — live search — */
let searchTimer;
function onLiveSearch(event){
  const value = event.target.value;
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.query = value;
    state.visible = PAGE_SIZE;
    syncInputs();
    if (state.view !== 'menu') setView('menu');
    renderMenu();
  }, 160);
}
$('#homeSearchInput').addEventListener('input', onLiveSearch);
$('#menuSearchInput').addEventListener('input', onLiveSearch);

/* — sort — */
$('#sortSelect').addEventListener('change', event => {
  state.sort = event.target.value;
  state.visible = PAGE_SIZE;
  renderMenu();
});

/* — load more — */
$('#loadMore').addEventListener('click', () => {
  state.visible += PAGE_SIZE;
  renderMenu();
});

/* — back to top — */
const toTop = $('#toTop');
window.addEventListener('scroll', () => {
  toTop.classList.toggle('show', window.scrollY > 620);
}, { passive: true });
toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

/* — keyboard — */
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && $('#modal').classList.contains('open')){
    closeModal();
    return;
  }
  if (event.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){
    event.preventDefault();
    $('#headerSearch').click();
  }
});

/* — focus trap inside modal — */
$('#modal').addEventListener('keydown', event => {
  if (event.key !== 'Tab') return;
  const focusable = $$('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', $('#modalSheet'))
    .filter(el => !el.disabled && el.offsetParent !== null);
  if (!focusable.length) return;

  const first = focusable[0];
  const last = focusable[focusable.length - 1];

  if (event.shiftKey && document.activeElement === first){
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last){
    event.preventDefault();
    first.focus();
  }
});

/* — hash change (back/forward) — */
window.addEventListener('hashchange', () => {
  const match = location.hash.match(/^#recipe-(\d+)$/);
  if (match && state.byId.has(Number(match[1]))) openRecipe(Number(match[1]));
});

/* -------------------------------------------------------------------------
   16. INIT
------------------------------------------------------------------------- */
(function init(){
  $('#year').textContent = new Date().getFullYear();
  updateFavCounters();
  loadRecipes();
})();
