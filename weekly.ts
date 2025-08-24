function updateWeeklyUI() {
    updateWeeklyList();
    updateWeeklyTotals();
    updateDailyCaloriesMinMax();
    renderWeeklyChart();
    updateWeekDateRange();
    updateNavigationButtons();
}

function updateWeeklyList() {
    const weekData = getWeekData();
    const weeklyListElement = document.getElementById('weekly-list');
    weeklyListElement.innerHTML = weekData.map((calories, index) => {
        if (calories === 0) return '';
        const caloriesSaved = DAILY_MAXIMUMS[index] - calories;
        const color = caloriesSaved >= 0 ? '#4B5EAA' : '#C0392B';
        return `
            <li class="list-group-item d-flex justify-content-between align-items-center">
                ${DAYS_OF_WEEK[index]}: ${calories} cals
                <span style="color: ${color}">(${Math.abs(caloriesSaved)} cals)</span>
            </li>
        `;
    }).join('');
}

function updateWeeklyTotals() {
    const weekData = getWeekData();
    const totalConsumed = weekData.reduce((a, b) => a + b, 0);
    const remainingCalories = TOTAL_WEEKLY_CALORIES - totalConsumed;
    let totalSavedCalories = 0;
    weekData.forEach((entry, index) => {
        const dailySaved = DAILY_MAXIMUMS[index] - entry;
        totalSavedCalories += dailySaved;
    });

    document.getElementById('weekly-total').textContent = `Total Consumed: ${totalConsumed}`;
    document.getElementById('weekly-remaining').textContent = `Total Remaining: ${remainingCalories}`;
    document.getElementById('weekly-saved').textContent = `Total Saved: ${totalSavedCalories}`;
}

function updateDailyCaloriesMinMax() {
    const currentDateStr = getDateString(currentDate);
    let lowestCalories = Number.MAX_VALUE;
    let highestCalories = 0;
    let lowestCaloriesDate = '';
    let highestCaloriesDate = '';

    Object.keys(foodLog).forEach(dateStr => {
        if (dateStr !== currentDateStr) {
            const calories = foodLog[dateStr].reduce((sum, item) => sum + item.calories, 0);
            if (calories < lowestCalories) {
                lowestCalories = calories;
                lowestCaloriesDate = dateStr;
            }
            if (calories > highestCalories) {
                highestCalories = calories;
                highestCaloriesDate = dateStr;
            }
        }
    });

    document.getElementById('lowest-daily-calories').textContent = lowestCalories !== Number.MAX_VALUE ? `${lowestCalories} cals` : '--';
    document.getElementById('lowest-daily-calories-date').textContent = lowestCalories !== Number.MAX_VALUE ? `${lowestCaloriesDate}` : '';
    document.getElementById('highest-daily-calories').textContent = highestCalories !== 0 ? `${highestCalories} cals` : '--';
    document.getElementById('highest-daily-calories-date').textContent = highestCalories !== 0 ? `${highestCaloriesDate}` : '';
}

function renderWeeklyChart() {
    const ctx = document.getElementById('weeklyChart').getContext('2d');
    const weekData = getWeekData();

    const colorTransparentRed = 'rgba(255, 99, 132, 0.5)';
    const colorTransparentGreen = 'rgba(75, 192, 192, 0.5)';
    const colorSolidRed = 'rgba(255, 99, 132, 1)';
    const colorSolidGreen = 'rgba(75, 192, 192, 1)';

    const backgroundColors = weekData.map(calories => calories > 1500 ? colorTransparentRed : colorTransparentGreen);
    const borderColors = weekData.map(calories => calories > 1500 ? colorSolidRed : colorSolidGreen);
    
    const maxCalories = Math.max(...weekData, 1500);
    const yAxisMax = Math.ceil(maxCalories / 500) * 500;

    if (weeklyChart) weeklyChart.destroy();
    weeklyChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: DAYS_OF_WEEK,
            datasets: [{
                label: 'Calories Consumed',
                data: weekData,
                backgroundColor: backgroundColors,
                borderColor: borderColors,
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    max: yAxisMax,
                }
            },
            plugins: {
                tooltip: {
                    callbacks: {
                        label: (context) => `${context.raw} cals (Limit: ${DAILY_MAXIMUMS[context.dataIndex]})`
                    }
                }
            }
        }
    });
}

function getWeekData() {
    const weekData = Array(DAYS_PER_WEEK).fill(0);
    for (let i = 0; i < DAYS_PER_WEEK; i++) {
        const day = new Date(currentWeekStart.getTime() + i * MS_PER_DAY);
        const dateStr = getDateString(day);
        if (foodLog[dateStr]) {
            weekData[i] = foodLog[dateStr].reduce((sum, item) => sum + item.calories, 0);
        }
    }
    return weekData;
}

function updateWeekDateRange() {
    const weekStart = new Date(currentWeekStart);
    const weekEnd = new Date(weekStart.getTime() + (DAYS_PER_WEEK - 1) * MS_PER_DAY);
    const formatDate = (date) => `${date.getMonth() + 1}/${date.getDate()}`;
    document.getElementById('week-input').value = `${formatDate(weekStart)} - ${formatDate(weekEnd)}`;
}

function updateNavigationButtons() {
    document.getElementById('prev-week-button').disabled = false;
    document.getElementById('next-week-button').disabled = false;
}