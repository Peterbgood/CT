function updateWeeklyTotalsUI() {
    updateWeeklyTotalsList();
    updateWeeklyCaloriesMinMax();
    renderWeeklyTotalsChart();
}

function updateWeeklyTotalsList() {
    const { weeks } = getWeeklyTotalsData();
    const weeklyTotalsListElement = document.getElementById('weekly-totals-list');
    weeklyTotalsListElement.innerHTML = '';

    weeks.reverse().forEach(week => {
        const weekNumber = getWeekNumber(week.weekStart);
        weeklyTotalsListElement.innerHTML += `
            <li class="list-group-item d-flex justify-content-between align-items-center">
                <span>Week ${weekNumber}</span>
                <span>${week.total} cals</span>
            </li>
        `;
    });
}

function updateWeeklyCaloriesMinMax() {
    const currentWeekStartStr = getDateString(currentWeekStart);
    const { totals, weeks } = getWeeklyTotalsData();
    let lowestWeeklyCalories = Number.MAX_VALUE;
    let highestWeeklyCalories = 0;
    let lowestWeekDate = '';
    let highestWeekDate = '';

    totals.forEach((total, index) => {
        const weekStartStr = getDateString(weeks[index].weekStart);
        if (weekStartStr !== currentWeekStartStr) {
            if (total < lowestWeeklyCalories) {
                lowestWeeklyCalories = total;
                lowestWeekDate = weekStartStr;
            }
            if (total > highestWeeklyCalories) {
                highestWeeklyCalories = total;
                highestWeekDate = weekStartStr;
            }
        }
    });

    document.getElementById('lowest-weekly-calories').textContent = lowestWeeklyCalories !== Number.MAX_VALUE ? `${lowestWeeklyCalories} cals` : '--';
    document.getElementById('lowest-weekly-calories-date').textContent = lowestWeeklyCalories !== Number.MAX_VALUE ? `${lowestWeekDate}` : '';
    document.getElementById('highest-weekly-calories').textContent = highestWeeklyCalories !== 0 ? `${highestWeeklyCalories} cals` : '--';
    document.getElementById('highest-weekly-calories-date').textContent = highestWeeklyCalories !== 0 ? `${highestWeekDate}` : '';
}

function renderWeeklyTotalsChart() {
    const ctx = document.getElementById('weeklyTotalsChart').getContext('2d');
    const { labels, totals } = getWeeklyTotalsData();

    const colorTransparentRed = 'rgba(255, 99, 132, 0.5)';
    const colorTransparentGreen = 'rgba(75, 192, 192, 0.5)';
    const colorSolidRed = 'rgba(255, 99, 132, 1)';
    const colorSolidGreen = 'rgba(75, 192, 192, 1)';

    const backgroundColors = totals.map(total => total > TOTAL_WEEKLY_CALORIES ? colorTransparentRed : colorTransparentGreen);
    const borderColors = totals.map(total => total > TOTAL_WEEKLY_CALORIES ? colorSolidRed : colorSolidGreen);

    if (weeklyTotalsChart) weeklyTotalsChart.destroy();
    weeklyTotalsChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Weekly Calories Consumed',
                data: totals,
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
                    max: 15000,
                    title: {
                        display: true,
                        text: 'Total Calories'
                    }
                },
                x: {
                    title: {
                        display: true,
                        text: 'Week (Start Date)'
                    },
                    ticks: {
                        maxTicksLimit: 8,
                        autoSkip: true,
                        maxRotation: 45,
                        minRotation: 0
                    }
                }
            },
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: (context) => `${context.raw} cals`
                    }
                }
            }
        }
    });
}

function getWeeklyTotalsData() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const threeMonthsAgo = new Date(today.getTime() - THREE_MONTHS_MS);

    const weeklyTotals = {};
    Object.keys(foodLog).forEach(dateStr => {
        const date = new Date(dateStr);
        if (isNaN(date)) return;
        date.setHours(0, 0, 0, 0);

        if (date >= threeMonthsAgo && date <= today) {
            const weekStart = getWeekStart(date);
            const weekStartStr = getDateString(weekStart);
            const calories = foodLog[dateStr].reduce((sum, item) => sum + item.calories, 0);

            if (!weeklyTotals[weekStartStr]) {
                weeklyTotals[weekStartStr] = 0;
            }
            weeklyTotals[weekStartStr] += calories;
        }
    });

    const sortedWeeks = Object.keys(weeklyTotals).sort((a, b) => new Date(a) - new Date(b));

    return {
        labels: sortedWeeks.map(dateStr => {
            const date = new Date(dateStr);
            return `${date.getMonth() + 1}/${date.getDate()}`;
        }),
        totals: sortedWeeks.map(dateStr => weeklyTotals[dateStr]),
        weeks: sortedWeeks.map(dateStr => {
            return {
                weekStart: new Date(dateStr),
                total: weeklyTotals[dateStr]
            };
        })
    };
}