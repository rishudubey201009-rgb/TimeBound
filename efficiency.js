// Efficiency Module: Weighted scoring algorithm with weekday/weekend logic
const Efficiency = {
    /**
     * Calculate daily efficiency score
     * @param {string} date - Date string
     * @param {object} plan - Planned tasks
     * @param {object} actual - Actual time logged
     * @returns {object} Score data with breakdown
     */
    calculateDailyScore: function(date, plan, actual) {
        const dateKey = ConfigHelper.getDateKey(date);
        const scoringRules = ConfigHelper.getScoringRules(date);
        const dayType = ConfigHelper.isWeekend(date) ? 'weekend' : 'weekday';

        // Initialize score data
        const scoreData = {
            date: dateKey,
            dayType: dayType,
            scoringRules: scoringRules,
            categoryBreakdown: {},
            baseScore: 0,
            penalties: [],
            bonuses: [],
            finalScore: 0,
            recommendations: []
        };

        // Step 1: Calculate category-wise completion
        const categoryStats = this.calculateCategoryStats(plan, actual);
        scoreData.categoryBreakdown = categoryStats;

        // Step 2: Calculate weighted base score
        scoreData.baseScore = this.calculateWeightedScore(categoryStats);

        // Step 3: Apply penalties
        const penalties = this.calculatePenalties(categoryStats, scoringRules, plan, actual);
        scoreData.penalties = penalties.reasons;
        scoreData.baseScore -= penalties.total;

        // Step 4: Apply bonuses
        const bonuses = this.calculateBonuses(categoryStats, plan, actual);
        scoreData.bonuses = bonuses.reasons;
        scoreData.baseScore += bonuses.total;

        // Step 5: Final score (0-100)
        scoreData.finalScore = Math.max(
            Config.efficiency.minScore,
            Math.min(Config.efficiency.maxScore, Math.round(scoreData.baseScore))
        );

        // Step 6: Generate recommendations
        scoreData.recommendations = this.generateRecommendations(categoryStats, scoreData.finalScore, scoringRules);

        return scoreData;
    },

    /**
     * Calculate statistics for each category
     */
    calculateCategoryStats: function(plan, actual) {
        const stats = {};

        // Initialize all categories
        Object.keys(Config.categoryWeights).forEach(category => {
            if (!Config.categoryWeights[category].isFixed) {
                stats[category] = {
                    planned: 0,
                    actual: 0,
                    completion: 0,
                    deviation: 0
                };
            }
        });

        // Calculate planned hours by category
        if (plan && plan.tasks) {
            plan.tasks.forEach(task => {
                if (stats[task.category]) {
                    stats[task.category].planned += task.duration / 60;  // Convert to hours
                }
            });
        }

        // Calculate actual hours by category
        if (actual && actual.logs) {
            // From planned tasks
            if (plan && plan.tasks) {
                plan.tasks.forEach(task => {
                    const log = actual.logs[task.id];
                    if (log && stats[task.category]) {
                        stats[task.category].actual += log.actualHours;
                    }
                });
            }

            // From unplanned tasks
            Object.entries(actual.logs).forEach(([id, log]) => {
                if (log.isUnplanned && stats[log.category]) {
                    stats[log.category].actual += log.actualHours;
                }
            });
        }

        // Calculate completion percentages and deviations
        Object.keys(stats).forEach(category => {
            const planned = stats[category].planned;
            const actual = stats[category].actual;

            if (planned > 0) {
                stats[category].completion = (actual / planned) * 100;
                stats[category].deviation = actual - planned;
            } else if (actual > 0) {
                // Unplanned work in this category
                stats[category].completion = 100;
                stats[category].deviation = actual;
            } else {
                stats[category].completion = 0;
                stats[category].deviation = 0;
            }
        });

        return stats;
    },

    /**
     * Calculate weighted base score (0-100)
     */
    calculateWeightedScore: function(categoryStats) {
        let score = 0;

        Object.entries(categoryStats).forEach(([category, stats]) => {
            const weight = Config.categoryWeights[category].weight;
            
            // Use completion percentage, but cap at 100%
            const categoryCompletion = Math.min(stats.completion, 100);
            
            // Weighted contribution to score
            score += (categoryCompletion * weight);
        });

        return score;
    },

    /**
     * Calculate penalties
     */
    calculatePenalties: function(categoryStats, scoringRules, plan, actual) {
        let totalPenalty = 0;
        const reasons = [];

        // 1. DSA Skip Penalty (Critical!)
        const dsaStats = categoryStats.dsa || { planned: 0, actual: 0 };
        if (dsaStats.planned > 0 && dsaStats.actual === 0) {
            const penalty = scoringRules.dsaSkipPenalty * 100;
            totalPenalty += penalty;
            reasons.push(`DSA completely skipped: -${penalty.toFixed(0)} points`);
        } else if (dsaStats.actual < scoringRules.minDSAHours) {
            const penalty = 10 * scoringRules.strictness;
            totalPenalty += penalty;
            reasons.push(`DSA below minimum (${scoringRules.minDSAHours}h): -${penalty.toFixed(0)} points`);
        }

        // 2. Task Skip Penalty
        if (plan && plan.tasks && actual && actual.logs) {
            let skippedCount = 0;
            plan.tasks.forEach(task => {
                const log = actual.logs[task.id];
                if (!log || log.actualHours === 0) {
                    skippedCount++;
                }
            });

            if (skippedCount > 0) {
                const penalty = skippedCount * Config.efficiency.skipPenalty * scoringRules.strictness;
                totalPenalty += penalty;
                reasons.push(`${skippedCount} task(s) skipped: -${penalty.toFixed(0)} points`);
            }
        }

        // 3. Low Total Hours Penalty
        const totalActual = Object.values(categoryStats).reduce((sum, s) => sum + s.actual, 0);
        if (totalActual < scoringRules.minTotalHours) {
            const penalty = 15 * scoringRules.strictness;
            totalPenalty += penalty;
            reasons.push(`Total hours below minimum: -${penalty.toFixed(0)} points`);
        }

        // 4. Severe Deviation Penalty (way over planned time - inefficiency)
        Object.entries(categoryStats).forEach(([category, stats]) => {
            if (stats.deviation > 2) {  // More than 2 hours over
                const penalty = 5;
                totalPenalty += penalty;
                reasons.push(`${ConfigHelper.getCategoryInfo(category).name} overrun: -${penalty} points`);
            }
        });

        return { total: totalPenalty, reasons: reasons };
    },

    /**
     * Calculate bonuses
     */
    calculateBonuses: function(categoryStats, plan, actual) {
        let totalBonus = 0;
        const reasons = [];

        // 1. DSA Excellence Bonus (exceeded planned time)
        const dsaStats = categoryStats.dsa || { planned: 0, actual: 0 };
        if (dsaStats.actual > dsaStats.planned && dsaStats.planned > 0) {
            const bonus = 10;
            totalBonus += bonus;
            reasons.push(`DSA exceeded plan: +${bonus} points`);
        }

        // 2. Consistency Bonus (maintaining streak)
        const streak = Storage.getCurrentStreak();
        if (streak >= 3) {
            const bonus = Config.efficiency.consistencyBonus;
            totalBonus += bonus;
            reasons.push(`${streak}-day streak: +${bonus} points`);
        }

        // 3. All Tasks Completed Bonus
        if (plan && plan.tasks && actual && actual.logs) {
            let allCompleted = true;
            plan.tasks.forEach(task => {
                const log = actual.logs[task.id];
                if (!log || log.actualHours === 0) {
                    allCompleted = false;
                }
            });

            if (allCompleted && plan.tasks.length > 0) {
                const bonus = 10;
                totalBonus += bonus;
                reasons.push(`All tasks completed: +${bonus} points`);
            }
        }

        // 4. Balanced Effort Bonus (good distribution across categories)
        const nonZeroCategories = Object.values(categoryStats).filter(s => s.actual > 0).length;
        if (nonZeroCategories >= 3) {
            const bonus = 5;
            totalBonus += bonus;
            reasons.push(`Balanced work (${nonZeroCategories} categories): +${bonus} points`);
        }

        return { total: totalBonus, reasons: reasons };
    },

    /**
     * Generate personalized recommendations
     */
    generateRecommendations: function(categoryStats, finalScore, scoringRules) {
        const recommendations = [];

        // Analyze DSA
        const dsaStats = categoryStats.dsa || { planned: 0, actual: 0 };
        if (dsaStats.actual === 0 && dsaStats.planned > 0) {
            recommendations.push('🚨 DSA is your #1 priority. Never skip it.');
        } else if (dsaStats.actual < scoringRules.minDSAHours) {
            recommendations.push(`Increase DSA time to at least ${scoringRules.minDSAHours} hours.`);
        } else if (dsaStats.actual >= dsaStats.planned * 1.2) {
            recommendations.push('✅ Excellent DSA commitment! Keep this up.');
        }

        // Analyze Python/AI-ML
        const pythonStats = categoryStats.python_aiml || { planned: 0, actual: 0 };
        if (pythonStats.planned > 0 && pythonStats.actual === 0) {
            recommendations.push('Don\'t neglect AI/ML learning - it\'s key for internships.');
        } else if (pythonStats.actual > 0) {
            recommendations.push('✅ Good balance with AI/ML work.');
        }

        // Overall score analysis
        if (finalScore < 40) {
            recommendations.push('⚠️ Critical: Reassess your time management strategy.');
            recommendations.push('Focus on completing fewer tasks well, rather than planning too many.');
        } else if (finalScore < 60) {
            recommendations.push('You\'re making progress, but consistency is needed.');
            recommendations.push('Try reducing distractions during planned work hours.');
        } else if (finalScore < 80) {
            recommendations.push('Solid performance! Fine-tune your execution.');
        } else {
            recommendations.push('🎉 Outstanding! Maintain this level of discipline.');
        }

        // Time utilization
        const totalActual = Object.values(categoryStats).reduce((sum, s) => sum + s.actual, 0);
        if (totalActual < scoringRules.minTotalHours) {
            recommendations.push(`Target at least ${scoringRules.minTotalHours} productive hours.`);
        }

        // Category-specific gaps
        Object.entries(categoryStats).forEach(([category, stats]) => {
            if (stats.planned > 0 && stats.completion < 30) {
                const categoryInfo = ConfigHelper.getCategoryInfo(category);
                recommendations.push(`${categoryInfo.name}: Only ${stats.completion.toFixed(0)}% completed.`);
            }
        });

        return recommendations;
    },

    /**
     * Get efficiency trend (improving/declining)
     */
    getEfficiencyTrend: function(days = 7) {
        const scores = Storage.getLastNDaysScores(days);
        const validScores = scores.filter(s => s.score !== null);

        if (validScores.length < 3) {
            return { trend: 'insufficient_data', change: 0 };
        }

        // Compare first half vs second half
        const mid = Math.floor(validScores.length / 2);
        const firstHalf = validScores.slice(0, mid);
        const secondHalf = validScores.slice(mid);

        const avgFirst = firstHalf.reduce((sum, s) => sum + s.score, 0) / firstHalf.length;
        const avgSecond = secondHalf.reduce((sum, s) => sum + s.score, 0) / secondHalf.length;

        const change = avgSecond - avgFirst;

        let trend = 'stable';
        if (change > 10) trend = 'improving';
        else if (change < -10) trend = 'declining';

        return { trend, change: change.toFixed(1) };
    }
};
