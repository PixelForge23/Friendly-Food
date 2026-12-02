// డేటా వేరియబుల్స్
let allRecipes = [];
let currentPage = 1;
const itemsPerPage = 8;

// డమ్మీ డేటా (మీరు 4000 రెసిపీలు ఉన్న JSON ఫైల్ ని ఇక్కడ లింక్ చేయవచ్చు)
// ఉదాహరణకు: fetch('data/recipes.json')
const dummyData = [
    { id: 1, name: "Spicy Chicken Curry", category: "Indian", img: "https://images.unsplash.com/photo-1565557623262-b51c2513a641?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60", time: "30 min" },
    { id: 2, name: "Creamy Pasta", category: "Italian", img: "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60", time: "20 min" },
    { id: 3, name: "Veggie Burger", category: "Fast Food", img: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60", time: "15 min" },
    { id: 4, name: "Avocado Salad", category: "Healthy", img: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60", time: "10 min" },
    { id: 5, name: "Beef Steak", category: "American", img: "https://images.unsplash.com/photo-1600891964092-4316c288032e?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60", time: "25 min" },
    { id: 6, name: "Sushi Platter", category: "Japanese", img: "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60", time: "40 min" },
    { id: 7, name: "Pancakes", category: "Breakfast", img: "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60", time: "15 min" },
    { id: 8, name: "Chocolate Cake", category: "Dessert", img: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60", time: "45 min" }
];

// ఇక్కడ మీరు 4000 రెసిపీల డేటాను లోడ్ చేయవచ్చు
// ఉదాహరణకు: allRecipes = [...dummyData, ...మీ 4000 డేటా];

// సింపుల్ గా డమ్మీ డేటాను వాడుతున్నాము
allRecipes = dummyData; 

// రెసిపీలను రెండర్ చేసే ఫంక్షన్
function renderRecipes(page) {
    const container = document.getElementById('recipeContainer');
    container.innerHTML = '';
    
    const start = (page - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    const paginatedItems = allRecipes.slice(start, end);

    paginatedItems.forEach(recipe => {
        const card = document.createElement('div');
        card.className = 'recipe-card';
        card.innerHTML = `
            <img src="${recipe.img}" alt="${recipe.name}">
            <div class="recipe-info">
                <h3>${recipe.name}</h3>
                <span class="tag">${recipe.category}</span>
                <p><i class="fas fa-clock"></i> ${recipe.time}</p>
            </div>
        `;
        container.appendChild(card);
    });
}

// పేజినేషన్ బటన్స్ సృష్టించడం
function setupPagination() {
    const paginationContainer = document.getElementById('pagination');
    paginationContainer.innerHTML = '';
    const pageCount = Math.ceil(allRecipes.length / itemsPerPage);

    for (let i = 1; i <= pageCount; i++) {
        const btn = document.createElement('button');
        btn.innerText = i;
        btn.className = `page-btn ${i === currentPage ? 'active' : ''}`;
        btn.addEventListener('click', () => {
            currentPage = i;
            renderRecipes(currentPage);
            setupPagination(); // బటన్స్ రీఫ్రెష్
        });
        paginationContainer.appendChild(btn);
    }
}

// ఇనిషియల్ లోడ్
document.addEventListener('DOMContentLoaded', () => {
    renderRecipes(currentPage);
    setupPagination();
});
