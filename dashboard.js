function updateDashboardUI() {
    updateDashboardMetrics();
    renderFoodDistributionChart();
    renderDailyCalorieTrendChart();
}

function updateDashboardMetrics() {
    let totalCalories = 0;
    let daysCount = 0;
    Object.keys(foodLog).forEach(dateStr => {
        const calories = foodLog[dateStr].reduce((sum, item) => sum + item.calories, 0);
        totalCalories += calories;
        daysCount++;
    });
    const avgDailyCalories = daysCount > 0 ? Math.round(totalCalories / daysCount) : 0;
    document.getElementById('avg-daily-calories').textContent = avgDailyCalories > 0 ? `${avgDailyCalories} cals` : '--';

    let totalWeight = 0;
    let weightCount = 0;
    Object.keys(weightLog).forEach(dateStr => {
        totalWeight += weightLog[dateStr];
        weightCount++;
    });
    const avgWeight = weightCount > 0 ? Math.round(totalWeight / weightCount * 10) / 10 : 0;
    document.getElementById('avg-weight').textContent = avgWeight > 0 ? `${avgWeight} lbs` : '--';

    const weightDates = Object.keys(weightLog).sort();
    if (weightDates.length >= 2) {
        const earliestWeight = weightLog[weightDates[0]];
        const latestWeight = weightLog[weightDates[weightDates.length - 1]];
        const weightChange = Math.round((latestWeight - earliestWeight) * 10) / 10;
        document.getElementById('weight-change').textContent = weightChange >= 0 ? `+${weightChange} lbs` : `${weightChange} lbs`;
    } else {
        document.getElementById('weight-change').textContent = '--';
    }
}

function renderFoodDistributionChart() {
    const ctx = document.getElementById('foodDistributionChart').getContext('2d');
    const foodCategories = {};
    Object.values(foodLog).forEach(day => {
        day.forEach(item => {
            const name = item.name.toLowerCase();
            if (!foodCategories[name]) {
                foodCategories[name] = 0;
            }
            foodCategories[name] += item.calories;
        });
    });

    const topFoods = Object.entries(foodCategories)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .reduce((obj, [key, value]) => {
            obj[key] = value;
            return obj;
        }, {});

    const labels = Object.keys(topFoods);
    const data = Object.values(topFoods);

    if (foodDistributionChart) foodDistributionChart.destroy();
    foodDistributionChart = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: [
                    'rgba(255, 99, 132, 0.5)',
                    'rgba(54, 162, 235, 0.5)',
                    'rgba(255, 206, 86, 0.5)',
                    'rgba(75, 192, 192, 0.5)',
                    'rgba(153, 102, 255, 0.5)'
                ],
                borderColor: [
                    'rgba(255, 99, 132, 1)',
                    'rgba(54, 162, 235, 1)',
                    'rgba(255, 206, 86, 1)',
                    'rgba(75, 192, 192, 1)',
                    'rgba(153, 102, 255, 1)'
                ],
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top'
                },
                tooltip: {
                    callbacks: {
                        label: (context) => `${context.label}: ${context.raw} cals`
                    }
                }
            }
        }
    });
}

function renderDailyCalorieTrendChart() {
    const ctx = document.getElementById('dailyCalorieTrendChart').getContext('2d');
    const sortedDates = Object.keys(foodLog).sort();
    const calorieData = sortedDates.map(dateStr => ({
        date: dateStr,
        calories: foodLog[dateStr].reduce((sum, item) => sum + item.calories, 0)
    }));

    const labels = calorieData.map(entry => entry.date);
    const calories = calorieData.map(entry => entry.calories);

    const maxCalories = calories.length > 0 ? Math.max(...calories) : 1500;
    const yAxisMax = Math.ceil(maxCalories / 500) * 500;

    if (dailyCalorieTrendChart) dailyCalorieTrendChart.destroy();
    dailyCalorieTrendChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Daily Calories',
                data: calories,
                borderColor: 'rgba(75, 94, 170, 1)',
                backgroundColor: 'rgba(75, 94, 170, 0.2)',
                fill: true,
                tension: 0.1,
                pointRadius: 4,
                pointHoverRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: {
                    title: {
                        display: true,
                        text: 'Date'
                    },
                    ticks: {
                        maxTicksLimit: 8,
                        autoSkip: true,
                        maxRotation: 45,
                        minRotation: 0
                    }
                },
                y: {
                    title: {
                        display: true,
                        text: 'Calories'
                    },
                    beginAtZero: true,
                    max: yAxisMax
                }
            },
            plugins: {
                tooltip: {
                    callbacks: {
                        label: (context) => `${context.raw} cals`
                    }
                }
            }
        }
    });
}