// Analytics Module: Insights and visualizations
const Analytics = {
    charts: {},
    currentDate: null,

    init: function() {
        this.currentDate = document.getElementById('selectedDate').value;
        this.setupEventListeners();
        this.updateQuickStats();
        this.refresh();
    },

    setupEventListeners: function() {
        // Export data
        document.getElementById('exportData').addEventListener('click', () => this.exportData());

        // Reset data
        document.getElementById('resetData').addEventListener('click', () => this.resetData());

        // Date change
        document.getElementById('selectedDate').addEventListener('change', (e) => {
            this.currentDate = e.target.value;
            this.updateQuickStats();
        });
    },

    refresh: function() {
        this.renderEfficiencyChart();
        this.renderCategoryChart();
        this.updateInsights();
        this.renderWeeklyBreakdown();
    },

    updateQuickStats: function() {
        const dateKey = ConfigHelper.getDateKey(this.currentDate || new Date());
        
        // Today's score
        const todayScore = Storage.getScore(dateKey);
        const scoreEl = document.getElementById('todayScore');
        if (todayScore) {
            scoreEl.textContent = todayScore.finalScore;
            scoreEl.style.color = this.getScoreColor(todayScore.finalScore);
        } else {
            scoreEl.textContent = '--';
            scoreEl.style.color = '';
        }

        // Weekly average
        const weeklyAvg = Storage.getWeeklyAverage();
        document.getElementById('weeklyAvg').textContent = weeklyAvg || '--';

        // Streak
        const streak = Storage.getCurrentStreak();
        document.getElementById('currentStreak').textContent = streak + ' days';

        // Available time (for today)
        if (Planner && Planner.updateAvailableTime) {
            Planner.updateAvailableTime();
        }
    },

    getScoreColor: function(score) {
        if (score >= 80) return '#16a34a';
        if (score >= 60) return '#2563eb';
        if (score >= 40) return '#ea580c';
        return '#dc2626';
    },

    renderEfficiencyChart: function() {
        const ctx = document.getElementById('efficiencyChart');
        if (!ctx) return;

        // Get last 7 days data
        const data = Storage.getLastNDaysScores(7);

        // Destroy existing chart
        if (this.charts.efficiency) {
            this.charts.efficiency.destroy();
        }

        // Create chart
        this.charts.efficiency = new Chart(ctx, {
            type: 'line',
            data: {
                labels: data.map(d => {
                    const date = new Date(d.date);
                    return `${date.getMonth() + 1}/${date.getDate()}`;
                }),
                datasets: [{
                    label: 'Efficiency Score',
                    data: data.map(d => d.score),
                    borderColor: '#2563eb',
                    backgroundColor: 'rgba(37, 99, 235, 0.1)',
                    tension: 0.3,
                    fill: true,
                    pointBackgroundColor: data.map(d => {
                        if (!d.score) return '#d1d5db';
                        return this.getScoreColor(d.score);
                    }),
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    pointRadius: 6
                }, {
                    label: 'Target (60)',
                    data: Array(7).fill(60),
                    borderColor: '#ea580c',
                    borderDash: [5, 5],
                    borderWidth: 2,
                    pointRadius: 0,
                    fill: false
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        display: true,
                        position: 'top'
                    },
                    tooltip: {
                        callbacks: {
                            title: function(context) {
                                const index = context[0].dataIndex;
                                return data[index].dayName;
                            },
                            label: function(context) {
                                const value = context.parsed.y;
                                return value ? `Score: ${value}` : 'No data';
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 100,
                        ticks: {
                            callback: function(value) {
                                return value;
                            }
                        }
                    }
                }
            }
        });
    },

    renderCategoryChart: function() {
        const ctx = document.getElementById('categoryChart');
        if (!ctx) return;

        // Calculate total hours by category for last 7 days
        const categoryTotals = {};
        const data = Storage.getLastNDaysScores(7);

        data.forEach(dayData => {
            if (dayData.data && dayData.data.categoryBreakdown) {
                Object.entries(dayData.data.categoryBreakdown).forEach(([category, stats]) => {
                    if (!categoryTotals[category]) {
                        categoryTotals[category] = 0;
                    }
                    categoryTotals[category] += stats.actual;
                });
            }
        });

        // Prepare chart data
        const categories = Object.keys(categoryTotals);
        const hours = Object.values(categoryTotals);
        const colors = categories.map(cat => ConfigHelper.getCategoryInfo(cat).color);
        const labels = categories.map(cat => ConfigHelper.getCategoryInfo(cat).name);

        // Destroy existing chart
        if (this.charts.category) {
            this.charts.category.destroy();
        }

        // Create chart
        this.charts.category = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: hours,
                    backgroundColor: colors,
                    borderWidth: 2,
                    borderColor: '#fff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        display: true,
                        position: 'bottom'
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const label = context.label || '';
                                const value = context.parsed;
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = ((value / total) * 100).toFixed(1);
                                return `${label}: ${value.toFixed(1)}h (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });
    },

    updateInsights: function() {
        const data = Storage.getLastNDaysScores(7);
        const validScores = data.filter(d => d.score !== null);

        // Best day
        if (validScores.length > 0) {
            const best = validScores.reduce((max, curr) => 
                curr.score > max.score ? curr : max
            );
            document.getElementById('bestDay').textContent = 
                `${best.dayName}: ${best.score}`;
        } else {
            document.getElementById('bestDay').textContent = 'No data yet';
        }

        // Worst day
        if (validScores.length > 0) {
            const worst = validScores.reduce((min, curr) => 
                curr.score < min.score ? curr : min
            );
            document.getElementById('worstDay').textContent = 
                `${worst.dayName}: ${worst.score}`;
        } else {
            document.getElementById('worstDay').textContent = 'No data yet';
        }

        // Most skipped
        const mostSkipped = Storage.getMostSkipped(7);
        document.getElementById('mostSkipped').textContent = mostSkipped;

        // Time leakage
        const leakage = Storage.getTimeLeakage(7);
        document.getElementById('timeLeakage').textContent = 
            `${leakage.hours.toFixed(1)}h ${leakage.type}`;
    },

    renderWeeklyBreakdown: function() {
        const container = document.getElementById('weeklyBreakdown');
        const data = Storage.getLastNDaysScores(7);

        container.innerHTML = '';

        data.forEach(dayData => {
            const div = document.createElement('div');
            div.className = 'day-stat';

            const score = dayData.score || 0;
            const color = score > 0 ? this.getScoreColor(score) : '#d1d5db';

            div.innerHTML = `
                <div class="date">
                    <strong>${dayData.dayName}</strong><br>
                    <small>${dayData.date}</small>
                </div>
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${score}%; background: ${color};"></div>
                </div>
                <div class="score">${score > 0 ? score : '--'}</div>
            `;

            container.appendChild(div);
        });
    },

    exportData: function() {
        const data = Storage.exportData();
        const dataStr = JSON.stringify(data, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `timebound_data_${new Date().toISOString().split('T')[0]}.json`;
        link.click();
        
        URL.revokeObjectURL(url);
        
        alert('✅ Data exported successfully!');
    },

    resetData: function() {
        if (Storage.clearAll()) {
            alert('✅ All data has been reset.');
            this.updateQuickStats();
            this.refresh();
            
            // Refresh other modules
            if (Planner && Planner.refresh) Planner.refresh();
            if (Tracker && Tracker.refresh) Tracker.refresh();
        }
    }
};
