document.addEventListener('DOMContentLoaded', function () {
    const searchInput = document.getElementById('search-input');
    const searchBtn = document.getElementById('search-btn');
    const categoryFilter = document.getElementById('category-filter');
    const areaFilter = document.getElementById('area-filter');
    const resultsContainer = document.getElementById('results-container');
    const recipeModal = document.getElementById('recipe-modal');
    const closeModal = document.getElementById('close-modal');
    const recipeDetails = document.getElementById('recipe-details');

    let categories = [];
    let areas = [];
    let allRecipes = [];

    // Initialize the application
    async function init() {
        await fetchCategories();
        await fetchAreas();
        await fetchRandomRecipes();
    }

    // Fetch recipe categories
    async function fetchCategories() {
        try {
            const response = await fetch('https://www.themealdb.com/api/json/v1/1/list.php?c=list');
            const data = await response.json();

            categories = data.meals.map(category => category.strCategory);
            categories.sort();

            // Populate category filter
            categories.forEach(category => {
                const option = document.createElement('option');
                option.value = category;
                option.textContent = category;
                categoryFilter.appendChild(option);
            });
        } catch (error) {
            console.error('Error fetching categories:', error);
        }
    }

    // Fetch recipe areas (cuisines)
    async function fetchAreas() {
        try {
            const response = await fetch('https://www.themealdb.com/api/json/v1/1/list.php?a=list');
            const data = await response.json();

            areas = data.meals.map(area => area.strArea);
            areas.sort();

            // Populate area filter
            areas.forEach(area => {
                const option = document.createElement('option');
                option.value = area;
                option.textContent = area;
                areaFilter.appendChild(option);
            });
        } catch (error) {
            console.error('Error fetching areas:', error);
        }
    }

    // Fetch random recipes for initial display
    // Fetch Indian recipes instead of random
async function fetchRandomRecipes() {
    resultsContainer.innerHTML = '<div class="loading"><i class="fas fa-spinner fa-spin"></i> Loading Indian recipes...</div>';

    try {
        // Fetch all Indian recipes
        const response = await fetch('https://www.themealdb.com/api/json/v1/1/filter.php?a=Indian');
        const data = await response.json();

        if (data.meals) {
            // fetch full details for each recipe
            const promises = data.meals.map(meal =>
                fetch(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${meal.idMeal}`).then(res => res.json())
            );

            const results = await Promise.all(promises);
            allRecipes = results.map(r => r.meals[0]);

            displayRecipes(allRecipes);
        } else {
            resultsContainer.innerHTML = `
                <div class="no-results">
                    <i class="fas fa-utensils fa-3x" style="margin-bottom: 20px;"></i>
                    <h2>No Indian recipes found</h2>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error fetching Indian recipes:', error);
        resultsContainer.innerHTML = `
            <div class="no-results">
                <i class="fas fa-exclamation-circle fa-3x" style="margin-bottom: 20px;"></i>
                <h2>Error loading recipes</h2>
                <p>Please check your connection and try again</p>
            </div>
        `;
    }
}

    // Search for recipes by name
    async function searchRecipes(searchTerm) {
        resultsContainer.innerHTML = '<div class="loading"><i class="fas fa-spinner fa-spin"></i> Searching recipes...</div>';

        try {
            const response = await fetch(`https://www.themealdb.com/api/json/v1/1/search.php?s=${searchTerm}`);
            const data = await response.json();

            if (data.meals) {
                allRecipes = data.meals;
                displayRecipes(allRecipes);
            } else {
                resultsContainer.innerHTML = `
                            <div class="no-results">
                                <i class="fas fa-search fa-3x" style="margin-bottom: 20px;"></i>
                                <h2>No recipes found</h2>
                                <p>Try a different search term</p>
                            </div>
                        `;
            }
        } catch (error) {
            console.error('Error searching recipes:', error);
        }
    }

    // Filter recipes by category and area
    function filterRecipes() {
        const categoryValue = categoryFilter.value;
        const areaValue = areaFilter.value;

        let filteredRecipes = allRecipes;

        if (categoryValue) {
            filteredRecipes = filteredRecipes.filter(recipe => recipe.strCategory === categoryValue);
        }

        if (areaValue) {
            filteredRecipes = filteredRecipes.filter(recipe => recipe.strArea === areaValue);
        }

        displayRecipes(filteredRecipes);

        if (filteredRecipes.length === 0) {
            resultsContainer.innerHTML = `
                        <div class="no-results">
                            <i class="fas fa-filter fa-3x" style="margin-bottom: 20px;"></i>
                            <h2>No recipes match your filters</h2>
                            <p>Try adjusting your filters</p>
                        </div>
                    `;
        }
    }

    // Display recipes in the results container
    function displayRecipes(recipes) {
        resultsContainer.innerHTML = '';

        recipes.forEach(recipe => {
            const recipeCard = document.createElement('div');
            recipeCard.className = 'recipe-card';

            recipeCard.innerHTML = `
                        <div class="recipe-image">
                            ${recipe.strMealThumb ?
                    `<img src="${recipe.strMealThumb}" alt="${recipe.strMeal}">` :
                    `<i class="fas fa-utensils fa-4x"></i>`
                }
                        </div>
                        <div class="recipe-content">
                            <span class="recipe-category">${recipe.strCategory}</span>
                            <h3 class="recipe-title">${recipe.strMeal}</h3>
                            <div class="recipe-meta">
                                <span><i class="fas fa-globe"></i> ${recipe.strArea || 'Unknown'}</span>
                            </div>
                            <button class="view-recipe" data-id="${recipe.idMeal}">View Recipe</button>
                        </div>
                    `;

            resultsContainer.appendChild(recipeCard);
        });

        // Add event listeners to view recipe buttons
        document.querySelectorAll('.view-recipe').forEach(button => {
            button.addEventListener('click', function () {
                const recipeId = this.getAttribute('data-id');
                fetchRecipeDetails(recipeId);
            });
        });
    }

    // Fetch detailed recipe information
    async function fetchRecipeDetails(recipeId) {
        try {
            const response = await fetch(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${recipeId}`);
            const data = await response.json();

            if (data.meals) {
                showRecipeDetails(data.meals[0]);
            }
        } catch (error) {
            console.error('Error fetching recipe details:', error);
        }
    }

    // Show recipe details in modal
    function showRecipeDetails(recipe) {
        // Extract ingredients and measurements
        const ingredients = [];
        for (let i = 1; i <= 20; i++) {
            if (recipe[`strIngredient${i}`] && recipe[`strIngredient${i}`].trim() !== '') {
                ingredients.push({
                    ingredient: recipe[`strIngredient${i}`],
                    measure: recipe[`strMeasure${i}`]
                });
            }
        }

        // Build ingredients list HTML
        const ingredientsHTML = ingredients.map(item => `
                    <div class="ingredient-item">
                        <i class="fas fa-check-circle"></i>
                        <span>${item.measure} ${item.ingredient}</span>
                    </div>
                `).join('');

        // Build recipe details HTML
        recipeDetails.innerHTML = `
                    <h2>${recipe.strMeal}</h2>
                    <div class="recipe-meta">
                        <span class="recipe-category">${recipe.strCategory}</span>
                        <span class="recipe-category">${recipe.strArea}</span>
                    </div>
                    ${recipe.strMealThumb ? `<img src="${recipe.strMealThumb}" alt="${recipe.strMeal}">` : ''}
                    
                    <h3>Ingredients</h3>
                    <div class="ingredient-list">
                        ${ingredientsHTML}
                    </div>
                    
                    <h3>Instructions</h3>
                    <div class="recipe-instructions">
                        ${recipe.strInstructions ? recipe.strInstructions.replace(/\r\n/g, '<br>') : 'No instructions available.'}
                    </div>
                    
                    ${recipe.strYoutube ? `
                        <h3>Video Tutorial</h3>
                        <p><a href="${recipe.strYoutube}" target="_blank">Watch on YouTube</a></p>
                    ` : ''}
                `;

        // Show the modal
        recipeModal.style.display = 'block';
    }

    // Event listeners
    searchBtn.addEventListener('click', function () {
        const searchTerm = searchInput.value.trim();
        if (searchTerm) {
            searchRecipes(searchTerm);
        }
    });

    searchInput.addEventListener('keypress', function (e) {
        if (e.key === 'Enter') {
            const searchTerm = searchInput.value.trim();
            if (searchTerm) {
                searchRecipes(searchTerm);
            }
        }
    });

    categoryFilter.addEventListener('change', filterRecipes);
    areaFilter.addEventListener('change', filterRecipes);

    closeModal.addEventListener('click', function () {
        recipeModal.style.display = 'none';
    });

    window.addEventListener('click', function (e) {
        if (e.target === recipeModal) {
            recipeModal.style.display = 'none';
        }
    });

    // Initialize the application
    init();
});
