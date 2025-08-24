function updateWeightUI() {
    updateWeightMinMax();
    updateWeightList();
    renderWeightChart();
}

function updateWeightMinMax() {
    let lowestWeight = Number.MAX_VALUE;
    let highestWeight = 0;
    let lowestWeightDate = '';
    let highestWeightDate = '';

    Object.keys(weightLog).forEach(dateStr => {
        const weight = weightLog[dateStr];
        if (weight < lowestWeight) {
            lowestWeight = weight;
            lowestWeightDate = dateStr;
        }
        if (weight > highestWeight) {
            highestWeight = weight;
            highestWeightDate = dateStr;
        }
    });

    document.getElementById('lowest-weight-display').textContent = lowestWeight !== Number.MAX_VALUE ? `${lowestWeight} lbs` : '--';
    document.getElementById('lowest-weight-date').textContent = lowestWeight !== Number.MAX_VALUE ? `${lowestWeightDate}` : '';
    document.getElementById('highest-weight-display').textContent = highestWeight !== 0 ? `${highestWeight} lbs` : '--';
    document.getElementById('highest-weight-date').textContent = highestWeight !== 0 ? `${highestWeightDate}` : '';
}

function updateWeightList() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const threeMonthsAgo = new Date(today.getTime() - THREE_MONTHS_MS);
    
    const weightData = [];
    Object.keys(weightLog).forEach(dateStr => {
        const date = new Date(dateStr);
        if (isNaN(date)) return;
        date.setHours(0, 0, 0, 0);
        if (date >= threeMonthsAgo && date <= today) {
            weightData.push({
                date: date,
                weight: weightLog[dateStr]
            });
        }
    });

    weightData.sort((a, b) => b.date - a.date);

    const weightListElement = document.getElementById('weight-list');
    weightListElement.innerHTML = '';

    const weeks = {};
    weightData.forEach(entry => {
        const weekStart = getWeekStart(entry.date);
        const weekStartStr = getDateString(weekStart);
        const weekNumber = getWeekNumber(weekStart);
        if (!weeks[weekStartStr]) {
            weeks[weekStartStr] = {
                weekNumber: weekNumber,
                days: []
            };
        }
        weeks[weekStartStr].days.push({ date: getDateString(entry.date), weight: entry.weight, rawDate: entry.date });
    });

    const sortedWeekStarts = Object.keys(weeks).sort((a, b) => new Date(b) - new Date(a));

    sortedWeekStarts.forEach(weekStartStr => {
        const week = weeks[weekStartStr];
        const weekStart = new Date(weekStartStr);
        const formatDate = (date) => `${date.getMonth() + 1}/${date.getDate()}/${date.getFullYear()}`;
        weightListElement.innerHTML += `
            <li class="list-group-item week-divider">Week ${week.weekNumber} (${formatDate(weekStart)})</li>
        `;
        week.days.sort((a, b) => b.rawDate - a.rawDate);
        week.days.forEach(day => {
            const dayIndex = (new Date(day.date).getDay() + 6) % 7;
            weightListElement.innerHTML += `
                <li class="list-group-item d-flex justify-content-between align-items-center">
                    ${DAYS_OF_WEEK[dayIndex]}
                    <span style="text-align: right;">${day.weight} lbs</span>
                </li>
            `;
        });
    });
}

function renderWeightChart() {
    const ctx = document.getElementById('weightChart').getContext('2d');
    const { labels, weights } = getThreeMonthWeightData();

    const minWeight = weights.length > 0 ? Math.min(...weights) : 100;
    const maxWeight = weights.length > 0 ? Math.max(...weights) : 200;
    const padding = (maxWeight - minWeight) * 0.1 || 10;

    if (weightChart) weightChart.destroy();
    weightChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Weight (lbs)',
                data: weights,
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
                        text: 'Weight (lbs)'
                    },
                    min: minWeight - padding,
                    max: maxWeight + padding,
                    beginAtZero: false
                }
            },
            plugins: {
                tooltip: {
                    callbacks: {
                        label: (context) => `${context.raw} lbs`
                    }
                },
                legend: {
                    display: true
                }
            }
        }
    });
}

function getThreeMonthWeightData() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const threeMonthsAgo = new Date(today.getTime() - THREE_MONTHS_MS);
    
    const weightData = [];
    Object.keys(weightLog).forEach(dateStr => {
        const date = new Date(dateStr);
        if (isNaN(date)) return;
        date.setHours(0, 0, 0, 0);
        if (date >= threeMonthsAgo && date <= today) {
            weightData.push({
                date: date,
                weight: weightLog[dateStr]
            });
        }
    });

    weightData.sort((a, b) => a.date - b.date);
    
    return {
        labels: weightData.map(entry => getDateString(entry.date)),
        weights: weightData.map(entry => entry.weight)
    };
}