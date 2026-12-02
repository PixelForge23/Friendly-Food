// ==========================================
// 1. డేటా వేరియబుల్స్
// ==========================================
let allRecipes = [];
let filteredRecipes = [];
let currentPage = 1;
const itemsPerPage = 8;

// ==========================================
// 2. డమ్మీ డేటా (బ్యాకప్ కోసం మాత్రమే)
// ==========================================
const dummyData = [
    { id: 1, name: "Spicy Chicken Curry", category: "Indian", img: "https://images.unsplash.com/photo-1565557623262-b51c2513a641?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60", time: "30 min", blog_url: "https://yourblogname.blogspot.com/2024/05/spicy-chicken-curry.html" },
    { id: 2, name: "Creamy Pasta", category: "Italian", img: "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60", time: "20 min", blog_url: "https://yourblogname.blogspot.com/2024/05/creamy-pasta.html" },
    { id: 3, name: "Veggie Burger", category: "Fast Food", img: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60", time: "15 min", blog_url: "#" },
    { id: 4, name: "Avocado Salad", category: "Healthy", img: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60", time: "10 min", blog_url: "#" },
    { id: 5, name: "Beef Steak", category: "American", img: "https://images.unsplash.com/photo-1600891964092-4316c288032e?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60", time: "25 min", blog_url: "#" },
    { id: 6, name: "Sushi Platter", category: "Japanese", img: "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60", time: "40 min", blog_url: "#" },
    { id: 7, name: "Pancakes", category: "Breakfast", img: "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60", time: "15 min", blog_url: "#" },
    { id: 8, name: "Chocolate Cake", category: "Dessert", img: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60", time: "45 min", blog_url: "#" }
];

// ==========================================
// 3. రెసిపీలను రెండర్ చేసే ఫంక్షన్
// ==========================================
function renderRecipes(dataToRender, page) {
    const container = document.getElementById('recipeContainer');
    container.innerHTML = '';
    
    const start = (page - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    const paginatedItems = dataToRender.slice(start, end);

    if (paginatedItems.length === 0) {
        container.innerHTML = '<p style="text-align:center; grid-column: 1/-1;">No recipes found 😔</p>';
        return;
    }

    paginatedItems.forEach(recipe => {
        const card = document.createElement('div');
        card.className = 'recipe-card';
        
        const blogLink = recipe.blog_url ? recipe.blog_url : '#'; 

        card.innerHTML = `
            <img src="${recipe.img}" alt="${recipe.name}">
            <div class="recipe-info">
                <h3>${recipe.name}</h3>
                <span class="tag">${recipe.category}</span>
                <p><i class="fas fa-clock"></i> ${recipe.time}</p>
                <a href="${blogLink}" target="_blank" class="read-more-btn">
                    Read More <i class="fas fa-arrow-right"></i>
                </a>
            </div>
        `;
        container.appendChild(card);
    });
}

// ==========================================
// 4. పేజినేషన్ బటన్స్ సృష్టించడం
// ==========================================
function setupPagination(dataToPaginate) {
    const paginationContainer = document.getElementById('pagination');
    paginationContainer.innerHTML = '';
    const pageCount = Math.ceil(dataToPaginate.length / itemsPerPage);

    for (let i = 1; i <= pageCount; i++) {
        const btn = document.createElement('button');
        btn.innerText = i;
        btn.className = `page-btn ${i === currentPage ? 'active' : ''}`;
        btn.addEventListener('click', () => {
            currentPage = i;
            renderRecipes(dataToPaginate, currentPage);
            setupPagination(dataToPaginate); 
        });
        paginationContainer.appendChild(btn);
    }
}

// ==========================================
// 5. JSON డేటాను లోడ్ చేయడం (అసలు మార్పు ఇక్కడే)
// ==========================================
async function loadRecipes() {
    try {
        // మీ data/recipes.json ఫైల్ ని లోడ్ చేయడం
        const response = await fetch('data/recipes.json');
        
        if (!response.ok) {
            throw new Error('JSON ఫైల్ లోడ్ అవ్వలేదు');
        }
        
        const data = await response.json();
        
        // JSON లో డేటా ఉంటే దాన్ని వాడండి, లేకపోతే dummyData వాడండి
        if (Array.isArray(data) && data.length > 0) {
            allRecipes = data;
            console.log("JSON నుండి లోడ్ అయ్యింది:", allRecipes.length, "రెసిపీలు");
        } else {
            allRecipes = dummyData;
            console.log("JSON ఖాళీగా ఉంది, dummyData వాడుతున్నాము");
        }
    } catch (error) {
        // ఏదైనా ఎర్రర్ వస్తే dummyData వాడండి
        console.error("JSON లోడ్ ఎర్రర్:", error);
        console.log("బ్యాకప్ గా dummyData వాడుతున్నాము");
        allRecipes = dummyData;
    }
    
    filteredRecipes = allRecipes;
    
    // డేటా లోడ్ అయ్యాక రెండర్ చేయడం
    renderRecipes(filteredRecipes, currentPage);
    setupPagination(filteredRecipes);
}

// ==========================================
// 6. ఇనిషియల్ లోడ్ & సెర్చ్ లాజిక్
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    // మొదట JSON డేటాను లోడ్ చేయడం
    loadRecipes();

    // సెర్చ్ ఇన్‌పుట్ లాజిక్
    const searchInput = document.getElementById('searchInput');
    
    if (searchInput) {
        searchInput.addEventListener('input', function(e) {
            const searchTerm = e.target.value.toLowerCase();
            
            filteredRecipes = allRecipes.filter(recipe => 
                recipe.name.toLowerCase().includes(searchTerm) || 
                recipe.category.toLowerCase().includes(searchTerm)
            );
            
            currentPage = 1; 
            renderRecipes(filteredRecipes, currentPage);
            setupPagination(filteredRecipes);
        });
    }
});
