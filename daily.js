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

    totalCaloriesText.style.color = '#1A73E8';
    remainingCaloriesText.style.color = remainingCalories < 0 ? '#D32F2F' : '#34C759';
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
                                return { ...item, name: newName };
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
                            return { ...item, name: newName };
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

    // Subtle gradients for elegance
    const gradientUsed = ctx.createRadialGradient(150, 150, 60, 150, 150, 150);
    if (totalCaloriesUsed >= calorieLimit) {
        gradientUsed.addColorStop(0, '#FF9999'); // Soft red center
        gradientUsed.addColorStop(1, '#D32F2F'); // Darker red edge
    } else {
        gradientUsed.addColorStop(0, '#66D9D9'); // Pastel green center
        gradientUsed.addColorStop(1, '#34C759'); // Slightly darker green edge
    }
    const gradientRemaining = ctx.createRadialGradient(150, 150, 60, 150, 150, 150);
    gradientRemaining.addColorStop(0, '#E6E6E6'); // Very light gray center
    gradientRemaining.addColorStop(1, '#CCCCCC'); // Slightly darker gray edge

    let chartData, backgroundColors, borderColors;
    if (totalCaloriesUsed >= calorieLimit) {
        chartData = [totalCaloriesUsed];
        backgroundColors = [gradientUsed];
        borderColors = ['#D32F2F'];
    } else {
        chartData = [totalCaloriesUsed, remainingCalories];
        backgroundColors = [gradientUsed, gradientRemaining];
        borderColors = ['#34C759', '#CCCCCC'];
    }

    // Percentage for central label
    const percentageUsed = Math.min((totalCaloriesUsed / calorieLimit) * 100, 100).toFixed(0);

    if (dailyChart) dailyChart.destroy();
    dailyChart = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: totalCaloriesUsed >= calorieLimit ? ['Calories Used'] : ['Calories Used', 'Remaining Calories'],
            datasets: [{
                data: chartData,
                backgroundColor: backgroundColors,
                borderColor: borderColors,
                borderWidth: 2,
                shadowOffsetX: 2,
                shadowOffsetY: 2,
                shadowBlur: 5,
                shadowColor: 'rgba(0, 0, 0, 0.2)',
                hoverOffset: 15
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    position: 'bottom',
                    labels: {
                        font: {
                            size: 12,
                            family: "'Helvetica Neue', 'Arial', sans-serif"
                        },
                        boxWidth: 15,
                        padding: 10,
                        usePointStyle: true,
                        pointStyle: 'circle'
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(0, 0, 0, 0.7)',
                    titleFont: { size: 12, family: "'Helvetica Neue', 'Arial', sans-serif" },
                    bodyFont: { size: 12, family: "'Helvetica Neue', 'Arial', sans-serif" },
                    callbacks: {
                        label: function (context) {
                            if (context.label === 'Calories Used') {
                                return `Calories Used: ${data.totalCaloriesUsed} cals`;
                            } else if (context.label === 'Remaining Calories') {
                                return `Remaining Calories: ${data.remainingCalories} cals`;
                            }
                        }
                    }
                },
                annotation: {
                    annotations: {
                        percentageLabel: {
                            type: 'label',
                            xValue: 150,
                            yValue: 150,
                            content: `${percentageUsed}%`,
                            enabled: true,
                            backgroundColor: 'rgba(0, 0, 0, 0.5)',
                            color: '#FFFFFF',
                            font: {
                                size: 14,
                                family: "'Helvetica Neue', 'Arial', sans-serif",
                                weight: 'normal'
                            },
                            borderRadius: 3,
                            padding: 4,
                            borderWidth: 1,
                            borderColor: '#FFB300' // Happy yellow accent
                        }
                    }
                }
            },
            animation: {
                duration: 800,
                easing: 'easeInOutCubic'
            },
            cutout: '70%'
        }
    });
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