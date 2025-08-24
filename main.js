let dailyChart, weeklyChart, weightChart, weeklyTotalsChart, foodDistributionChart, dailyCalorieTrendChart;
let data = {
    totalCaloriesUsed: 0,
    remainingCalories: 1500
};
let currentDate = new Date();
let currentWeekStart = getWeekStart(currentDate);
let foodLog = {};
let weightLog = {};
let weekData = {};
let currentView = 'daily';
const TOTAL_WEEKLY_CALORIES = 10500;
const DAILY_MAXIMUMS = Array(7).fill(1500);
const DAYS_PER_WEEK = 7;
const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const MS_PER_WEEK = MS_PER_DAY * DAYS_PER_WEEK;
const THREE_MONTHS_MS = 90 * MS_PER_DAY;

function getWeekStart(date) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    const day = d.getDay();
    const daysToMonday = (day + 6) % 7;
    d.setDate(d.getDate() - daysToMonday);
    return d;
}

function getWeekNumber(date) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + 3 - (d.getDay() + 6) % 7);
    const week1 = new Date(d.getFullYear(), 0, 4);
    return 1 + Math.round(((d.getTime() - week1.getTime()) / 86400000 - 3 + (week1.getDay() + 6) % 7) / 7);
}

function getCalorieLimit(date) {
    return 1500;
}

function getDateString(date) {
    return date.toLocaleString('en-US', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        timeZone: 'America/New_York',
    });
}

function isDateInCurrentWeek(date) {
    const weekStart = new Date(currentWeekStart);
    const weekEnd = new Date(weekStart.getTime() + (DAYS_PER_WEEK - 1) * MS_PER_DAY);
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return d >= weekStart && d <= weekEnd;
}

function saveData() {
    const dateStr = getDateString(currentDate);
    const foodListElement = document.getElementById('food-list');
    const foodItems = foodListElement.children;

    foodLog[dateStr] = [];
    Array.from(foodItems).forEach(item => {
        const name = item.querySelector('.food-name').textContent;
        const calories = parseInt(item.querySelector('.calories').textContent);
        foodLog[dateStr].push({ name, calories });
    });

    localStorage.setItem('foodLog', JSON.stringify(foodLog));
    localStorage.setItem('weightLog', JSON.stringify(weightLog));
    localStorage.setItem('weekData', JSON.stringify(weekData));
    localStorage.setItem('currentDate', dateStr);
    localStorage.setItem('currentWeekStart', currentWeekStart.toISOString());
}

function exportData() {
    const exportData = { foodLog, weightLog, weekData };
    const dataStr = JSON.stringify(exportData, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'weight_tracker_data.json';
    a.click();
    URL.revokeObjectURL(url);
}

function importData(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const importedData = JSON.parse(e.target.result);
            if (importedData.foodLog && importedData.weightLog) {
                foodLog = importedData.foodLog;
                weightLog = importedData.weightLog;
                weekData = importedData.weekData || {};
                localStorage.setItem('foodLog', JSON.stringify(foodLog));
                localStorage.setItem('weightLog', JSON.stringify(weightLog));
                localStorage.setItem('weekData', JSON.stringify(weekData));
                updateUI();
                alert('Data imported successfully!');
            } else {
                alert('Invalid data format. Please ensure the file contains foodLog and weightLog data.');
            }
        } catch (error) {
            console.error('Error importing data:', error);
            alert('Error importing data. Please ensure the file is a valid JSON.');
        }
        event.target.value = '';
    };
    reader.readAsText(file);
}

function loadData() {
    const storedFoodLog = localStorage.getItem('foodLog');
    if (storedFoodLog) {
        try {
            foodLog = JSON.parse(storedFoodLog);
        } catch (error) {
            console.error('Error parsing stored food log:', error);
            foodLog = {};
        }
    } else {
        foodLog = {};
    }

    const storedWeightLog = localStorage.getItem('weightLog');
    if (storedWeightLog) {
        try {
            weightLog = JSON.parse(storedWeightLog);
        } catch (error) {
            console.error('Error parsing stored weight log:', error);
            weightLog = {};
        }
    } else {
        weightLog = {};
    }

    const storedWeekData = localStorage.getItem('weekData');
    if (storedWeekData) {
        try {
            weekData = JSON.parse(storedWeekData);
        } catch (error) {
            console.error('Error parsing stored week data:', error);
            weekData = {};
        }
    } else {
        weekData = {};
    }

    currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);
    currentWeekStart = getWeekStart(currentDate);
    currentWeekStart.setHours(0, 0, 0, 0);
    currentView = 'daily';
    updateUI();
    setupDragAndDrop();
}

function updateUI() {
    if (currentView === 'daily') {
        updateDailyUI();
    } else if (currentView === 'weekly') {
        updateWeeklyUI();
    } else if (currentView === 'weekly-totals') {
        updateWeeklyTotalsUI();
    } else if (currentView === 'weight') {
        updateWeightUI();
    } else if (currentView === 'dashboard') {
        updateDashboardUI();
    }
}

function setupDragAndDrop() {
    const foodListElement = document.getElementById('food-list');
    new Sortable(foodListElement, {
        animation: 150,
        handle: '.drag-handle',
        touchStartThreshold: 10,
        onEnd: () => {
            updateFoodLogOrder();
            saveData();
        },
        onStart: (evt) => {
            const item = evt.item;
            const nameSpan = item.querySelector('.food-name');
            if (nameSpan === document.activeElement) {
                nameSpan.blur();
            }
        }
    });
}

function addWeight() {
    const weightInput = document.getElementById('weight-input');
    const weight = parseFloat(weightInput.value);
    if (isNaN(weight) || weight <= 0) {
        alert('Please enter a valid positive weight.');
        return;
    }
    const dateStr = getDateString(currentDate);
    weightLog[dateStr] = weight;
    weightInput.value = '';
    updateUI();
    if (isDateInCurrentWeek(currentDate)) updateWeeklyUI();
    updateWeightUI();
    saveData();
}

function resetCurrentWeek() {
    if (confirm('Are you sure you want to reset this week’s calorie data?')) {
        const weekStart = new Date(currentWeekStart);
        for (let i = 0; i < DAYS_PER_WEEK; i++) {
            const day = new Date(weekStart.getTime() + i * MS_PER_DAY);
            const dateStr = getDateString(day);
            delete foodLog[dateStr];
        }
        updateUI();
        saveData();
    }
}

document.getElementById('prev-date-button').addEventListener('click', () => {
    currentDate.setDate(currentDate.getDate() - 1);
    currentWeekStart = getWeekStart(currentDate);
    updateUI();
    saveData();
});

document.getElementById('next-date-button').addEventListener('click', () => {
    currentDate.setDate(currentDate.getDate() + 1);
    currentWeekStart = getWeekStart(currentDate);
    updateUI();
    saveData();
});

document.getElementById('prev-week-button').addEventListener('click', () => {
    currentWeekStart.setDate(currentWeekStart.getDate() - DAYS_PER_WEEK);
    updateUI();
    saveData();
});

document.getElementById('next-week-button').addEventListener('click', () => {
    currentWeekStart.setDate(currentWeekStart.getDate() + DAYS_PER_WEEK);
    updateUI();
    saveData();
});

document.getElementById('food-list').addEventListener('input', () => {
    saveData();
    if (isDateInCurrentWeek(currentDate)) updateWeeklyUI();
});

document.getElementById('add-weight-btn').addEventListener('click', () => {
    addWeight();
});

document.getElementById('export-button').addEventListener('click', exportData);
document.getElementById('import-button').addEventListener('change', importData);

const tabs = document.querySelectorAll('.nav-link');
tabs.forEach(tab => {
    tab.addEventListener('click', () => {
        const targetId = tab.getAttribute('data-bs-target').substring(1);
        currentView = targetId.split('-')[0] === 'weekly' && targetId.includes('totals') ? 'weekly-totals' : targetId.split('-')[0];
        updateUI();
    });
});

document.addEventListener('DOMContentLoaded', loadData);