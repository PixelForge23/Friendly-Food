#!/usr/bin/env node
/**
 * Friendly Food — recipe data validator
 * Usage: node tools/validate.js
 */

const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const REQUIRED = ['id', 'name', 'category', 'diet', 'prep', 'cook', 'serves', 'ingredients', 'steps'];

const VALID_CATEGORIES = new Set([
  'north-indian-veg','south-indian-veg','telangana','andhra','breakfast','lunch','dinner',
  'rice','biryani','chicken','mutton','fish','seafood','egg','chinese','indo-chinese',
  'street-food','snacks','veg-curries','dal','paneer','breads','italian','mexican','thai',
  'continental','bakery','indian-sweets','desserts','drinks'
]);

const errors = [];
const warnings = [];
const ids = new Map();
const names = new Map();
let total = 0;

function fail(msg){ errors.push(msg); }
function warn(msg){ warnings.push(msg); }

/* ---- load every batch file ---- */
const files = fs.existsSync(DATA_DIR)
  ? fs.readdirSync(DATA_DIR).filter(f => f.endsWith('.json')).sort()
  : [];

if (!files.length){
  console.error('No JSON files found in /data');
  process.exit(1);
}

console.log(`Validating ${files.length} data file(s)\n`);

for (const file of files){
  const full = path.join(DATA_DIR, file);
  let records;

  try{
    records = JSON.parse(fs.readFileSync(full, 'utf8'));
  }catch(err){
    fail(`${file}: invalid JSON — ${err.message}`);
    continue;
  }

  if (!Array.isArray(records)){
    fail(`${file}: root must be an array`);
    continue;
  }

  records.forEach((r, index) => {
    const where = `${file}[${index}]`;
    total++;

    /* required fields */
    for (const field of REQUIRED){
      if (r[field] === undefined || r[field] === null || r[field] === ''){
        fail(`${where}: missing required field "${field}"`);
      }
    }

    /* id */
    if (!Number.isInteger(r.id)){
      fail(`${where}: id must be an integer (got ${JSON.stringify(r.id)})`);
    } else {
      if (ids.has(r.id)){
        fail(`Duplicate id ${r.id} — in ${ids.get(r.id)} and ${where}`);
      } else {
        ids.set(r.id, where);
      }
    }

    /* name */
    if (typeof r.name === 'string'){
      const key = r.name.trim().toLowerCase();
      if (names.has(key)){
        warn(`Duplicate recipe name "${r.name}" — ${names.get(key)} and ${where}`);
      } else {
        names.set(key, where);
      }
      if (r.name.trim().length < 3) fail(`${where}: name too short`);
    }

    /* category */
    if (r.category && !VALID_CATEGORIES.has(r.category)){
      fail(`${where}: unknown category "${r.category}"`);
    }

    /* diet */
    if (r.diet && !['veg', 'nonveg'].includes(r.diet)){
      fail(`${where}: diet must be "veg" or "nonveg" (got "${r.diet}")`);
    }

    /* ingredients */
    if (Array.isArray(r.ingredients)){
      if (r.ingredients.length < 5){
        warn(`${where}: only ${r.ingredients.length} ingredients — expected 5+`);
      }
      r.ingredients.forEach((ing, i) => {
        if (typeof ing !== 'string' || !ing.trim()){
          fail(`${where}: ingredient ${i} is empty or not a string`);
        } else if (!/[–-]/.test(ing)){
          warn(`${where}: ingredient "${ing}" has no quantity separator (–)`);
        }
      });
    }

    /* steps */
    if (Array.isArray(r.steps)){
      if (r.steps.length < 8){
        warn(`${where}: only ${r.steps.length} steps — expected 8+`);
      }
      r.steps.forEach((step, i) => {
        if (typeof step !== 'string' || !step.trim()){
          fail(`${where}: step ${i} is empty or not a string`);
        }
      });
    }

    /* optional arrays */
    for (const field of ['tips', 'subs']){
      if (r[field] !== undefined && !Array.isArray(r[field])){
        fail(`${where}: "${field}" must be an array`);
      }
    }
  });
}

/* ---- report ---- */
console.log(`Total recipes validated: ${total}`);
console.log(`Unique ids: ${ids.size}`);
console.log(`Unique names: ${names.size}\n`);

if (warnings.length){
  console.log(`⚠  ${warnings.length} warning(s):`);
  warnings.slice(0, 40).forEach(w => console.log('   ' + w));
  if (warnings.length > 40) console.log(`   … and ${warnings.length - 40} more`);
  console.log('');
}

if (errors.length){
  console.log(`✖  ${errors.length} error(s):`);
  errors.slice(0, 60).forEach(e => console.log('   ' + e));
  if (errors.length > 60) console.log(`   … and ${errors.length - 60} more`);
  console.log('\nValidation FAILED');
  process.exit(1);
}

console.log('✔ Validation passed — no blocking errors.\n');

/* ---- coverage ---- */
const byCategory = new Map();
for (const file of files){
  let records;
  try{ records = JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8')); }
  catch{ continue; }
  if (!Array.isArray(records)) continue;
  for (const r of records){
    byCategory.set(r.category, (byCategory.get(r.category) || 0) + 1);
  }
}

console.log('Category coverage:');
for (const cat of [...VALID_CATEGORIES].sort()){
  const n = byCategory.get(cat) || 0;
  console.log(`   ${n === 0 ? '·' : '✓'} ${cat.padEnd(20)} ${n}`);
}
console.log(`\nProgress: ${total} / 4000 recipes (${(total / 40).toFixed(1)}%)`);
