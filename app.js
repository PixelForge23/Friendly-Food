// ==========================================
// 1. డేటా వేరియబుల్స్
// ==========================================
let allRecipes = [];
let filteredRecipes = [];
let currentPage = 1;
const itemsPerPage = 8;

// ==========================================
// 2. రెసిపీలను రెండర్ చేసే ఫంక్షన్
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
// 3. పేజినేషన్ బటన్స్ సృష్టించడం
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
// 4. JSON డేటాను లోడ్ చేయడం (అసలు మార్పు ఇక్కడే)
// ==========================================
async function loadRecipes() {
    try {
        // మీ data/recipes.json ఫైల్ ని లోడ్ చేయడం
        const response = await fetch('data/recipes.json');
        
        if (!response.ok) {
            throw new Error('JSON ఫైల్ లోడ్ అవ్వలేదు');
        }
        
        const data = await response.json();
        
        // JSON నుండి డేటా వచ్చింది
        allRecipes = data;
        filteredRecipes = allRecipes;
        
        console.log("✅ JSON నుండి లోడ్ అయ్యింది:", allRecipes.length, "రెసిపీలు");
        
    } catch (error) {
        // ఎర్రర్ వస్తే కన్సోల్ లో చూపించడం
        console.error("❌ JSON లోడ్ ఎర్రర్:", error);
        alert("recipes.json లోడ్ అవ్వలేదు. దయచేసి ఫైల్ పాత్ మరియు ఫార్మాట్ చెక్ చేయండి.");
        return;
    }
    
    // డేటా లోడ్ అయ్యాక రెండర్ చేయడం
    renderRecipes(filteredRecipes, currentPage);
    setupPagination(filteredRecipes);
}

// ==========================================
// 5. ఇనిషియల్ లోడ్ & సెర్చ్ లాజిక్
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
