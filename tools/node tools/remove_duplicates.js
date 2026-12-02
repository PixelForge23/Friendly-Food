// tools/remove_duplicates.js
const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'data', 'recipes.json');
const recipes = JSON.parse(fs.readFileSync(filePath, 'utf8'));

const seenIds = new Set();
const seenNames = new Set();
const uniqueRecipes = [];

recipes.forEach(recipe => {
    const nameKey = recipe.name.trim().toLowerCase();
    
    // ఐడీ లేదా పేరు ఇప్పటికే ఉంటే స్కిప్ చేయండి
    if (seenIds.has(recipe.id) || seenNames.has(nameKey)) {
        console.log(`🗑️ తీసేశారు: ${recipe.name} (ID: ${recipe.id})`);
        return;
    }
    
    seenIds.add(recipe.id);
    seenNames.add(nameKey);
    uniqueRecipes.push(recipe);
});

fs.writeFileSync(filePath, JSON.stringify(uniqueRecipes, null, 2));
console.log(`✅ పూర్తయింది! ${recipes.length} నుండి ${uniqueRecipes.length} రెసిపీలు మిగిలాయి.`);
