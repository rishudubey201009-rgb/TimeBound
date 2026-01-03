// Tracker Module: Log actual time spent
const Tracker = {
    currentDate: null,

    init: function() {
        this.currentDate = document.getElementById('selectedDate').value;
        this.setupEventListeners();
        this.refresh();
    },

    setupEventListeners: function() {
        // Calculate score button
        document.getElementById('calculateScore').addEventListener('click', () => this.calculateDailyScore());

        // Quick log button
        document.getElementById('addQuickLog').addEventListener('click', () => this.addQuickLog());

        // Date change
        document.getElementById('selectedDate').addEventListener('change', (e) => {
            this.currentDate = e.target.value;
            this.refresh();
        });
    },

    refresh: function() {
        this.currentDate = document.getElementById('selectedDate').value;
        this.displayTrackerTasks();
        this.displayExistingScore();
    },

    displayTrackerTasks: function() {
        const container = document.getElementById('trackerTasks');
        const dateKey = ConfigHelper.getDateKey(this.currentDate);
        const plan = Storage.getPlan(dateKey);
        const actual = Storage.getActual(dateKey);

        if (!plan || plan.tasks.length === 0) {
            container.innerHTML = '<div class="empty-state"><p>No tasks planned for this day. Go to the Planner tab to create your schedule.</p></div>';
            return;
        }

        container.innerHTML = '<h3>Log Time for Planned Tasks</h3>';

        // Sort tasks by start time
        const sortedTasks = plan.tasks.sort((a, b) => {
            return ConfigHelper.timeToMinutes(a.startTime) - ConfigHelper.timeToMinutes(b.startTime);
        });

        sortedTasks.forEach(task => {
            const categoryInfo = ConfigHelper.getCategoryInfo(task.category);
            const actualLog = actual && actual.logs ? actual.logs[task.id] : null;
            const actualHours = actualLog ? actualLog.actualHours : 0;

            const div = document.createElement('div');
            div.className = `tracker-task ${task.category}`;
            div.innerHTML = `
                <h4>${categoryInfo.name}: ${task.description}</h4>
                <p>Planned: ${task.startTime} - ${task.endTime} (${ConfigHelper.formatDuration(task.duration)})</p>
                <div class="tracker-input">
                    <input 
                        type="number" 
                        id="actual_${task.id}" 
                        placeholder="Hours spent (e.g., 2.5)" 
                        value="${actualHours > 0 ? actualHours : ''}"
                        step="0.5" 
                        min="0"
                        onchange="Tracker.updateActualTime(${task.id}, this.value)"
                    />
                    <label>hours</label>
                </div>
            `;
            container.appendChild(div);
        });

        // Show unplanned tasks if any
        if (actual && actual.logs) {
            const unplannedTasks = Object.entries(actual.logs).filter(([id, log]) => log.isUnplanned);
            
            if (unplannedTasks.length > 0) {
                const unplannedDiv = document.createElement('div');
                unplannedDiv.innerHTML = '<h3 style="margin-top: 30px;">Unplanned Tasks Logged</h3>';
                container.appendChild(unplannedDiv);

                unplannedTasks.forEach(([id, log]) => {
                    const categoryInfo = ConfigHelper.getCategoryInfo(log.category);
                    const div = document.createElement('div');
                    div.className = `tracker-task ${log.category}`;
                    div.innerHTML = `
                        <h4>${categoryInfo.name}: ${log.description}</h4>
                        <p>Actual: ${log.actualHours} hours (unplanned work)</p>
                    `;
                    container.appendChild(div);
                });
            }
        }
    },

    updateActualTime: function(taskId, value) {
        const dateKey = ConfigHelper.getDateKey(this.currentDate);
        const hours = parseFloat(value);

        if (isNaN(hours) || hours < 0) {
            alert('Please enter a valid number of hours');
            return;
        }

        Storage.updateActualTime(dateKey, taskId, hours);
    },

    addQuickLog: function() {
        const category = document.getElementById('quickCategory').value;
        const description = document.getElementById('quickDesc').value;
        const hours = document.getElementById('quickHours').value;

        // Validate
        if (!category) {
            alert('Please select a category');
            return;
        }
        if (!description.trim()) {
            alert('Please enter a description');
            return;
        }
        if (!hours || parseFloat(hours) <= 0) {
            alert('Please enter valid hours');
            return;
        }

        // Save
        const dateKey = ConfigHelper.getDateKey(this.currentDate);
        Storage.addUnplannedTask(dateKey, category, description, hours);

        // Clear form
        document.getElementById('quickCategory').value = '';
        document.getElementById('quickDesc').value = '';
        document.getElementById('quickHours').value = '';

        // Refresh
        this.displayTrackerTasks();
    },

    calculateDailyScore: function() {
        const dateKey = ConfigHelper.getDateKey(this.currentDate);
        const plan = Storage.getPlan(dateKey);
        const actual = Storage.getActual(dateKey);

        if (!plan || plan.tasks.length === 0) {
            alert('No plan exists for this day. Please plan your day first.');
            return;
        }

        // Calculate score using Efficiency module
        const scoreData = Efficiency.calculateDailyScore(this.currentDate, plan, actual);

        // Save score
        Storage.saveScore(dateKey, scoreData);

        // Display result
        this.displayScoreResult(scoreData);

        // Update quick stats
        Analytics.updateQuickStats();
    },

    displayScoreResult: function(scoreData) {
        const container = document.getElementById('scoreResult');
        
        // Determine rating
        let rating = '';
        let ratingColor = '';
        if (scoreData.finalScore >= 80) {
            rating = 'Excellent! 🎉';
            ratingColor = '#16a34a';
        } else if (scoreData.finalScore >= 60) {
            rating = 'Good Progress 👍';
            ratingColor = '#2563eb';
        } else if (scoreData.finalScore >= 40) {
            rating = 'Needs Improvement ⚠️';
            ratingColor = '#ea580c';
        } else {
            rating = 'Critical - Reassess Strategy 🚨';
            ratingColor = '#dc2626';
        }

        let html = `
            <div class="final-score" style="color: ${ratingColor}">${scoreData.finalScore}</div>
            <h3 style="color: ${ratingColor}">${rating}</h3>
            <p>Day Type: ${scoreData.dayType.toUpperCase()}</p>
        `;

        // Show breakdown
        html += '<div class="score-breakdown">';
        html += '<h4>Score Breakdown</h4>';

        // Category scores
        for (let [category, data] of Object.entries(scoreData.categoryBreakdown)) {
            const categoryInfo = ConfigHelper.getCategoryInfo(category);
            html += `
                <div class="breakdown-item">
                    <span>${categoryInfo.name}</span>
                    <span>
                        ${data.actual.toFixed(1)}h / ${data.planned.toFixed(1)}h 
                        (${data.completion.toFixed(0)}%)
                    </span>
                </div>
            `;
        }

        // Penalties and bonuses
        if (scoreData.penalties && scoreData.penalties.length > 0) {
            html += '<h4 style="margin-top: 20px; color: #dc2626;">Penalties Applied</h4>';
            scoreData.penalties.forEach(penalty => {
                html += `<div class="breakdown-item"><span>${penalty}</span></div>`;
            });
        }

        if (scoreData.bonuses && scoreData.bonuses.length > 0) {
            html += '<h4 style="margin-top: 20px; color: #16a34a;">Bonuses Earned</h4>';
            scoreData.bonuses.forEach(bonus => {
                html += `<div class="breakdown-item"><span>${bonus}</span></div>`;
            });
        }

        // Recommendations
        html += '<h4 style="margin-top: 20px;">Recommendations</h4>';
        scoreData.recommendations.forEach(rec => {
            html += `<div class="breakdown-item"><span>• ${rec}</span></div>`;
        });

        html += '</div>';

        container.innerHTML = html;
    },

    displayExistingScore: function() {
        const dateKey = ConfigHelper.getDateKey(this.currentDate);
        const score = Storage.getScore(dateKey);

        if (score) {
            this.displayScoreResult(score);
        } else {
            document.getElementById('scoreResult').innerHTML = '';
        }
    }
};
