function updateDailyUI() {
    updateTotalCalories();
    updateFoodList();
    updateWeightDisplay();
    renderDailyChart();
    displayCurrentDate();
}

function updateFoodLogOrder() {
    const dateStr = getDateString(currentDate);
    const foodListElement = document.getElementById('food-list');
    const foodItems = foodListElement.children;
    foodLog[dateStr] = [];

    Array.from(foodItems).forEach(item => {
        const name = item.querySelector('.food-name').textContent;
        const calories = parseInt(item.querySelector('.calories').textContent);
        foodLog[dateStr].push({ name, calories });
    });

    updateDailyUI();
    if (isDateInCurrentWeek(currentDate)) updateWeeklyUI();
}

function updateTotalCalories() {
    const dateStr = getDateString(currentDate);
    const totalCalories = foodLog[dateStr] ? foodLog[dateStr].reduce((acc, item) => acc + item.calories, 0) : 0;
    const calorieLimit = getCalorieLimit(currentDate);
    const remainingCalories = calorieLimit - totalCalories;

    const totalCaloriesText = document.querySelector('.text-primary');
    const totalCaloriesBadge = document.getElementById('total-calories');
    const remainingCaloriesBadge = document.getElementById('remaining-calories');
    const remainingCaloriesText = document.querySelector('.text-success');

    totalCaloriesBadge.innerText = totalCalories;
    remainingCaloriesBadge.innerText = remainingCalories;

    totalCaloriesText.style.color = '#2B4A8C';
    remainingCaloriesText.style.color = remainingCalories < 0 ? '#C0392B' : '#4B5EAA';
    remainingCaloriesBadge.className = remainingCalories < 0 ? 'badge bg-danger' : 'badge bg-success';

    data = {
        totalCaloriesUsed: totalCalories,
        remainingCalories: remainingCalories
    };
}

function updateFoodList() {
    const dateStr = getDateString(currentDate);
    const foodListElement = document.getElementById('food-list');
    foodListElement.innerHTML = '';

    if (foodLog[dateStr]) {
        const aggregatedFoods = {};
        foodLog[dateStr].forEach(entry => {
            const name = entry.name;
            if (!aggregatedFoods[name]) {
                aggregatedFoods[name] = { name, calories: 0 };
            }
            aggregatedFoods[name].calories += entry.calories;
        });

        const coffeeItems = [];
        const otherCalories = [];
        Object.values(aggregatedFoods).forEach(entry => {
            if (entry.name.toLowerCase().includes('coffee')) {
                coffeeItems.push(entry);
            } else {
                otherCalories.push(entry);
            }
        });

        const createListItem = (entry) => {
            const listItem = document.createElement('li');
            listItem.classList.add('list-group-item', 'd-flex', 'justify-content-between', 'align-items-center');
            listItem.setAttribute('draggable', 'true');

            const dragHandle = document.createElement('span');
            dragHandle.classList.add('drag-handle', 'me-2');
            dragHandle.innerHTML = '<i class="fas fa-grip-vertical"></i>';
            dragHandle.style.cursor = 'grab';

            const nameSpan = document.createElement('span');
            nameSpan.classList.add('food-name', 'form-control', 'flex-grow-1');
            nameSpan.contentEditable = 'true';
            nameSpan.textContent = entry.name;

            nameSpan.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    const newName = nameSpan.textContent.trim();
                    if (newName) {
                        foodLog[dateStr] = foodLog[dateStr].map(item => {
                            if (item.name === entry.name) {
                                return { item, name: newName };
                            }
                            return item;
                        });
                        updateFoodList();
                        if (isDateInCurrentWeek(currentDate)) updateWeeklyUI();
                        saveData();
                    } else {
                        nameSpan.textContent = entry.name;
                    }
                    nameSpan.blur();
                }
            });

            nameSpan.addEventListener('blur', () => {
                const newName = nameSpan.textContent.trim();
                if (newName && newName !== entry.name) {
                    foodLog[dateStr] = foodLog[dateStr].map(item => {
                        if (item.name === entry.name) {
                            return { item, name: newName };
                        }
                        return item;
                    });
                    updateFoodList();
                    if (isDateInCurrentWeek(currentDate)) updateWeeklyUI();
                    saveData();
                } else if (!newName) {
                    nameSpan.textContent = entry.name;
                }
            });

            const caloriesSpan = document.createElement('span');
            caloriesSpan.classList.add('calories', 'mx-2');
            caloriesSpan.textContent = `${entry.calories}`;

            const deleteButton = document.createElement('button');
            deleteButton.classList.add('btn', 'btn-sm', 'btn-danger');
            deleteButton.innerHTML = '<i class="bi-trash"></i>';

            deleteButton.addEventListener('click', () => {
                foodLog[dateStr] = foodLog[dateStr].filter(item => item.name !== entry.name);
                updateUI();
                if (isDateInCurrentWeek(currentDate)) updateWeeklyUI();
                saveData();
            });

            listItem.appendChild(dragHandle);
            listItem.appendChild(nameSpan);
            listItem.appendChild(caloriesSpan);
            listItem.appendChild(deleteButton);
            return listItem;
        };

        coffeeItems.reverse().forEach(entry => foodListElement.appendChild(createListItem(entry)));
        otherCalories.forEach(entry => foodListElement.appendChild(createListItem(entry)));
    }
}

function updateWeightDisplay() {
    const dateStr = getDateString(currentDate);
    const weightBadge = document.getElementById('current-weight');
    weightBadge.textContent = weightLog[dateStr] ? `${weightLog[dateStr]} lbs` : 'Not recorded';
}

function renderDailyChart() {
    const ctx = document.getElementById('caloriesChart').getContext('2d');
    let totalCaloriesUsed = data.totalCaloriesUsed;
    let remainingCalories = data.remainingCalories;
    const calorieLimit = getCalorieLimit(currentDate);

    if (totalCaloriesUsed < 0) {
        totalCaloriesUsed = 0;
        remainingCalories = calorieLimit;
    }

    const colorTransparentRed = 'rgba(255, 99, 132, 0.5)';
    const colorTransparentGreen = 'rgba(75, 192, 192, 0.5)';
    const colorSolidRed = 'rgba(255, 99, 132, 1)';
    const colorSolidGreen = 'rgba(75, 192, 192, 1)';

    let chartColorsUsed;
    let borderColorsUsed;

    if (totalCaloriesUsed >= calorieLimit) {
        chartColorsUsed = [colorTransparentRed];
        borderColorsUsed = [colorSolidRed];
        totalCaloriesUsed = calorieLimit;
        remainingCalories = 0;
    } else {
        chartColorsUsed = [colorTransparentGreen, 'rgba(200, 200, 200, 0.5)'];
        borderColorsUsed = [colorSolidGreen, 'rgba(200, 200, 200, 1)'];
    }

    if (!dailyChart) {
        dailyChart = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: ['Calories Used', 'Remaining Calories'],
                datasets: [{
                    data: [totalCaloriesUsed, remainingCalories],
                    backgroundColor: chartColorsUsed,
                    borderColor: borderColorsUsed,
                    borderWidth: 2,
                    cutout: '50%'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    tooltip: {
                        callbacks: {
                            label: function (context) {
                                if (context.label === 'Calories Used') {
                                    return `Calories Used: ${data.totalCaloriesUsed}`;
                                } else if (context.label === 'Remaining Calories') {
                                    return `Remaining Calories: ${data.remainingCalories}`;
                                }
                            }
                        }
                    }
                }
            }
        });
    } else {
        dailyChart.data.datasets[0].data[0] = totalCaloriesUsed;
        dailyChart.data.datasets[0].data[1] = remainingCalories;
        dailyChart.data.datasets[0].backgroundColor = chartColorsUsed;
        dailyChart.data.datasets[0].borderColor = borderColorsUsed;
        dailyChart.data.datasets[0].cutout = '50%';
        dailyChart.update();
    }
}

function displayCurrentDate() {
    const options = {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        timeZone: 'America/New_York',
    };
    const formatter = new Intl.DateTimeFormat('en-US', options);
    document.getElementById('date-input').value = formatter.format(currentDate);
}