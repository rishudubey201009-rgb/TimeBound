// Configuration: Hard Constraints and Weights
const Config = {
    // Fixed time blocks (locked, non-editable)
    fixedBlocks: [
        {
            name: "College + Travel",
            startTime: "07:30",
            endTime: "18:30",
            description: "College hours and commute time"
        },
        {
            name: "Diet Prep & Eating",
            startTime: "19:00",
            endTime: "20:30",
            description: "Meal preparation and dinner"
        },
        {
            name: "Gym",
            startTime: "21:00",
            endTime: "22:30",
            description: "Physical training"
        }
    ],

    // Task categories and their efficiency weights
    categoryWeights: {
        dsa: {
            name: "DSA (C++)",
            weight: 0.40,  // 40%
            priority: 1,
            color: "#dc2626"
        },
        python_aiml: {
            name: "Python / AI-ML",
            weight: 0.30,  // 30%
            priority: 2,
            color: "#2563eb"
        },
        college_work: {
            name: "College Academic Work",
            weight: 0.15,  // 15%
            priority: 3,
            color: "#ea580c"
        },
        web_projects: {
            name: "Web / Dashboard Projects",
            weight: 0.10,  // 10%
            priority: 4,
            color: "#16a34a"
        },
        gym: {
            name: "Gym",
            weight: 0.05,  // 5%
            priority: 5,
            color: "#8b5cf6",
            isFixed: true
        }
    },

    // Weekday vs Weekend scoring rules
    scoringRules: {
        weekday: {
            name: "Weekday",
            strictness: 1.0,  // Full penalties
            minDSAHours: 2.0,  // Minimum DSA hours expected
            minTotalHours: 4.0,  // Minimum total productive hours
            dsaSkipPenalty: 0.50,  // 50% score reduction if DSA skipped
            badge: "weekday"
        },
        weekend: {
            name: "Weekend",
            strictness: 0.7,  // 30% reduced penalties
            minDSAHours: 1.5,
            minTotalHours: 3.0,
            dsaSkipPenalty: 0.30,  // 30% reduction only
            badge: "weekend"
        }
    },

    // Available time windows (excluding fixed blocks)
    // These are calculated dynamically but here for reference
    flexibleWindows: [
        { start: "06:00", end: "07:30" },    // Morning
        { start: "18:30", end: "19:00" },    // Evening gap
        { start: "20:30", end: "21:00" },    // Pre-gym
        { start: "22:30", end: "24:00" }     // Night
    ],

    // Recommended sleep constraint (not enforced but tracked)
    recommendedSleep: {
        startTime: "00:00",
        endTime: "06:00",
        hours: 6
    },

    // Efficiency calculation constants
    efficiency: {
        maxScore: 100,
        minScore: 0,
        
        // Penalties
        skipPenalty: 20,  // Base penalty for skipping a planned task
        overTimePenalty: 5,  // Penalty per hour over-allocation
        
        // Bonuses
        earlyCompletionBonus: 10,  // Completing tasks earlier than planned
        consistencyBonus: 15,  // Daily consistency (3+ days streak)
        
        // Partial completion rewards
        partialCompletionMultiplier: 0.6  // 60% credit for partial work
    },

    // Time leakage detection thresholds
    leakageThresholds: {
        minDeviation: 30,  // Minutes of deviation to flag
        maxDeviation: 120  // Serious time leak
    },

    // Analytics settings
    analytics: {
        weekDays: 7,
        streakMinScore: 60  // Minimum score to maintain streak
    }
};

// Helper functions
const ConfigHelper = {
    // Check if a day is weekend
    isWeekend: function(date) {
        const day = new Date(date).getDay();
        return day === 0 || day === 6;  // Sunday or Saturday
    },

    // Get scoring rules for a specific date
    getScoringRules: function(date) {
        return this.isWeekend(date) ? 
            Config.scoringRules.weekend : 
            Config.scoringRules.weekday;
    },

    // Calculate total available minutes in a day (excluding fixed blocks)
    getTotalAvailableMinutes: function() {
        const totalMinutes = 24 * 60;
        let fixedMinutes = 0;

        Config.fixedBlocks.forEach(block => {
            const start = this.timeToMinutes(block.startTime);
            const end = this.timeToMinutes(block.endTime);
            fixedMinutes += end - start;
        });

        return totalMinutes - fixedMinutes;
    },

    // Convert time string (HH:MM) to minutes since midnight
    timeToMinutes: function(timeStr) {
        const [hours, minutes] = timeStr.split(':').map(Number);
        return hours * 60 + minutes;
    },

    // Convert minutes to time string (HH:MM)
    minutesToTime: function(minutes) {
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
    },

    // Check if a time range conflicts with fixed blocks
    hasTimeConflict: function(startTime, endTime) {
        const start = this.timeToMinutes(startTime);
        const end = this.timeToMinutes(endTime);

        for (let block of Config.fixedBlocks) {
            const blockStart = this.timeToMinutes(block.startTime);
            const blockEnd = this.timeToMinutes(block.endTime);

            // Check for overlap
            if ((start < blockEnd && end > blockStart)) {
                return { conflict: true, block: block };
            }
        }

        return { conflict: false };
    },

    // Format duration in minutes to readable string
    formatDuration: function(minutes) {
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        
        if (hours === 0) return `${mins}m`;
        if (mins === 0) return `${hours}h`;
        return `${hours}h ${mins}m`;
    },

    // Get category display info
    getCategoryInfo: function(categoryKey) {
        return Config.categoryWeights[categoryKey] || {
            name: "Unknown",
            weight: 0,
            priority: 999,
            color: "#gray"
        };
    },

    // Calculate expected hours for a category based on weight
    getExpectedHours: function(categoryKey, totalAvailableHours) {
        const info = this.getCategoryInfo(categoryKey);
        return totalAvailableHours * info.weight;
    },

    // Get date string in YYYY-MM-DD format
    getDateKey: function(date) {
        const d = new Date(date);
        return d.toISOString().split('T')[0];
    },

    // Get day name
    getDayName: function(date) {
        const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        return days[new Date(date).getDay()];
    }
};
