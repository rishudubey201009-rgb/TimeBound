// Storage Module: LocalStorage operations
const Storage = {
    keys: {
        plans: 'timebound_plans',
        actuals: 'timebound_actuals',
        scores: 'timebound_scores',
        settings: 'timebound_settings'
    },

    // Initialize storage with default data if needed
    init: function() {
        if (!this.get(this.keys.plans)) {
            this.set(this.keys.plans, {});
        }
        if (!this.get(this.keys.actuals)) {
            this.set(this.keys.actuals, {});
        }
        if (!this.get(this.keys.scores)) {
            this.set(this.keys.scores, {});
        }
        if (!this.get(this.keys.settings)) {
            this.set(this.keys.settings, {
                lastVisit: new Date().toISOString(),
                totalDaysTracked: 0
            });
        }
    },

    // Generic get from localStorage
    get: function(key) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : null;
        } catch (e) {
            console.error('Error reading from storage:', e);
            return null;
        }
    },

    // Generic set to localStorage
    set: function(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (e) {
            console.error('Error writing to storage:', e);
            return false;
        }
    },

    // === PLANS ===
    
    // Get plan for a specific date
    getPlan: function(dateKey) {
        const plans = this.get(this.keys.plans) || {};
        return plans[dateKey] || null;
    },

    // Save plan for a specific date
    savePlan: function(dateKey, tasks) {
        const plans = this.get(this.keys.plans) || {};
        plans[dateKey] = {
            date: dateKey,
            tasks: tasks,
            createdAt: new Date().toISOString()
        };
        return this.set(this.keys.plans, plans);
    },

    // Add a task to a plan
    addTaskToPlan: function(dateKey, task) {
        const plan = this.getPlan(dateKey) || { date: dateKey, tasks: [] };
        plan.tasks.push({
            id: Date.now(),
            ...task,
            createdAt: new Date().toISOString()
        });
        return this.savePlan(dateKey, plan.tasks);
    },

    // Remove a task from a plan
    removeTaskFromPlan: function(dateKey, taskId) {
        const plan = this.getPlan(dateKey);
        if (!plan) return false;
        
        plan.tasks = plan.tasks.filter(t => t.id !== taskId);
        return this.savePlan(dateKey, plan.tasks);
    },

    // Clear plan for a date
    clearPlan: function(dateKey) {
        const plans = this.get(this.keys.plans) || {};
        delete plans[dateKey];
        return this.set(this.keys.plans, plans);
    },

    // === ACTUALS ===
    
    // Get actual log for a specific date
    getActual: function(dateKey) {
        const actuals = this.get(this.keys.actuals) || {};
        return actuals[dateKey] || null;
    },

    // Save actual time log for a date
    saveActual: function(dateKey, logs) {
        const actuals = this.get(this.keys.actuals) || {};
        actuals[dateKey] = {
            date: dateKey,
            logs: logs,
            updatedAt: new Date().toISOString()
        };
        return this.set(this.keys.actuals, actuals);
    },

    // Update actual time for a specific task
    updateActualTime: function(dateKey, taskId, actualHours) {
        const actual = this.getActual(dateKey) || { date: dateKey, logs: {} };
        actual.logs[taskId] = {
            actualHours: parseFloat(actualHours),
            updatedAt: new Date().toISOString()
        };
        return this.saveActual(dateKey, actual.logs);
    },

    // Add unplanned task to actuals
    addUnplannedTask: function(dateKey, category, description, hours) {
        const actual = this.getActual(dateKey) || { date: dateKey, logs: {} };
        const unplannedId = `unplanned_${Date.now()}`;
        
        actual.logs[unplannedId] = {
            category: category,
            description: description,
            actualHours: parseFloat(hours),
            isUnplanned: true,
            addedAt: new Date().toISOString()
        };
        
        return this.saveActual(dateKey, actual.logs);
    },

    // === SCORES ===
    
    // Get score for a specific date
    getScore: function(dateKey) {
        const scores = this.get(this.keys.scores) || {};
        return scores[dateKey] || null;
    },

    // Save score for a date
    saveScore: function(dateKey, scoreData) {
        const scores = this.get(this.keys.scores) || {};
        scores[dateKey] = {
            date: dateKey,
            ...scoreData,
            calculatedAt: new Date().toISOString()
        };
        return this.set(this.keys.scores, scores);
    },

    // Get scores for a date range
    getScoresInRange: function(startDate, endDate) {
        const scores = this.get(this.keys.scores) || {};
        const result = [];
        
        const start = new Date(startDate);
        const end = new Date(endDate);
        
        for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
            const dateKey = ConfigHelper.getDateKey(d);
            if (scores[dateKey]) {
                result.push(scores[dateKey]);
            }
        }
        
        return result;
    },

    // Get last N days of scores
    getLastNDaysScores: function(days) {
        const scores = this.get(this.keys.scores) || {};
        const today = new Date();
        const result = [];
        
        for (let i = days - 1; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            const dateKey = ConfigHelper.getDateKey(date);
            
            result.push({
                date: dateKey,
                dayName: ConfigHelper.getDayName(date),
                score: scores[dateKey] ? scores[dateKey].finalScore : null,
                data: scores[dateKey] || null
            });
        }
        
        return result;
    },

    // === ANALYTICS ===
    
    // Calculate current streak
    getCurrentStreak: function() {
        const today = new Date();
        const minScore = Config.analytics.streakMinScore;
        let streak = 0;
        
        for (let i = 0; i < 365; i++) {  // Check up to a year back
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            const dateKey = ConfigHelper.getDateKey(date);
            const score = this.getScore(dateKey);
            
            if (score && score.finalScore >= minScore) {
                streak++;
            } else {
                break;
            }
        }
        
        return streak;
    },

    // Get weekly average score
    getWeeklyAverage: function() {
        const scores = this.getLastNDaysScores(7);
        const validScores = scores.filter(s => s.score !== null);
        
        if (validScores.length === 0) return 0;
        
        const sum = validScores.reduce((acc, s) => acc + s.score, 0);
        return Math.round(sum / validScores.length);
    },

    // Get most skipped category
    getMostSkipped: function(days = 7) {
        const skipped = {};
        const today = new Date();
        
        for (let i = 0; i < days; i++) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            const dateKey = ConfigHelper.getDateKey(date);
            
            const plan = this.getPlan(dateKey);
            const actual = this.getActual(dateKey);
            
            if (plan && plan.tasks) {
                plan.tasks.forEach(task => {
                    const actualLog = actual && actual.logs ? actual.logs[task.id] : null;
                    
                    if (!actualLog || actualLog.actualHours === 0) {
                        skipped[task.category] = (skipped[task.category] || 0) + 1;
                    }
                });
            }
        }
        
        // Find max
        let maxCategory = null;
        let maxCount = 0;
        
        for (let [category, count] of Object.entries(skipped)) {
            if (count > maxCount) {
                maxCount = count;
                maxCategory = category;
            }
        }
        
        return maxCategory ? ConfigHelper.getCategoryInfo(maxCategory).name : 'None';
    },

    // Calculate time leakage
    getTimeLeakage: function(days = 7) {
        let totalPlanned = 0;
        let totalActual = 0;
        const today = new Date();
        
        for (let i = 0; i < days; i++) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            const dateKey = ConfigHelper.getDateKey(date);
            
            const plan = this.getPlan(dateKey);
            const actual = this.getActual(dateKey);
            
            if (plan && plan.tasks) {
                plan.tasks.forEach(task => {
                    const plannedHours = task.duration / 60;  // Convert minutes to hours
                    totalPlanned += plannedHours;
                    
                    const actualLog = actual && actual.logs ? actual.logs[task.id] : null;
                    if (actualLog) {
                        totalActual += actualLog.actualHours;
                    }
                });
            }
        }
        
        const leakage = totalPlanned - totalActual;
        return {
            hours: Math.abs(leakage),
            type: leakage > 0 ? 'underutilization' : 'overworking'
        };
    },

    // === UTILITIES ===
    
    // Export all data as JSON
    exportData: function() {
        return {
            plans: this.get(this.keys.plans),
            actuals: this.get(this.keys.actuals),
            scores: this.get(this.keys.scores),
            settings: this.get(this.keys.settings),
            exportedAt: new Date().toISOString()
        };
    },

    // Import data from JSON
    importData: function(data) {
        if (data.plans) this.set(this.keys.plans, data.plans);
        if (data.actuals) this.set(this.keys.actuals, data.actuals);
        if (data.scores) this.set(this.keys.scores, data.scores);
        if (data.settings) this.set(this.keys.settings, data.settings);
        return true;
    },

    // Clear all data
    clearAll: function() {
        if (confirm('⚠️ This will delete ALL your data. Are you sure?')) {
            localStorage.clear();
            this.init();
            return true;
        }
        return false;
    },

    // Get total days tracked
    getTotalDaysTracked: function() {
        const scores = this.get(this.keys.scores) || {};
        return Object.keys(scores).length;
    }
};

// Initialize storage on load
Storage.init();
