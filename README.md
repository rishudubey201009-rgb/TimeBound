# TimeBound - Constraint-Aware Productivity Tracker

**A realistic productivity tracking system for college students with fixed schedules**

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)

## 🎯 Problem Statement

Traditional task management apps fail college students because they don't account for **real-world constraints**:

- **Fixed college hours** (7:30 AM - 6:30 PM)
- **Mandatory meal times** (7:00 PM - 8:30 PM)
- **Regular gym sessions** (9:00 PM - 10:30 PM)
- **Travel time** (included in college hours)

These apps let you plan 18 hours of work when you only have 6 hours available. They measure motivation, not execution.

**TimeBound solves this by:**
1. Enforcing hard time constraints
2. Preventing over-allocation
3. Measuring actual productivity against realistic plans
4. Using a weighted efficiency algorithm that prioritizes high-impact work (DSA, AI/ML)

## 🎓 User Context

This app is designed for a **B.Tech CSE 2nd Semester Student** with the goal of landing **AI/ML internships**.

### Hard Constraints (Non-Negotiable)
- **College + Travel:** 7:30 AM - 6:30 PM (11 hours)
- **Diet Prep & Eating:** 7:00 PM - 8:30 PM (1.5 hours)
- **Gym:** 9:00 PM - 10:30 PM (1.5 hours)
- **Total Fixed Time:** 14 hours/day
- **Flexible Time:** 10 hours/day (including sleep)

### Task Priorities
1. **DSA (C++)** - 40% weight (critical for coding interviews)
2. **Python / AI-ML** - 30% weight (core skill for internships)
3. **College Work** - 15% weight (maintain academics)
4. **Web Projects** - 10% weight (portfolio building)
5. **Gym** - 5% weight (health maintenance)

## ✨ Core Features

### 1. Constraint-Based Daily Planner
- **Fixed blocks are pre-filled and locked** - you can't schedule tasks during college, meals, or gym
- **Real-time conflict detection** - prevents overlapping tasks
- **Available time tracking** - shows exactly how much flexible time remains
- **Visual time allocation** - see your day at a glance

### 2. Weighted Efficiency Scoring Algorithm

The scoring system is **calculated, not guessed**:

```
Base Score = Σ (Category Completion % × Category Weight)

Final Score = Base Score - Penalties + Bonuses
```

#### Penalties
- **DSA Skip:** -50 points (weekdays) / -30 points (weekends)
- **Task Skip:** -20 points per task × strictness
- **Low Total Hours:** -15 points if below minimum
- **Time Overrun:** -5 points per hour over allocation

#### Bonuses
- **DSA Excellence:** +10 points (exceeded planned time)
- **Consistency Streak:** +15 points (3+ days)
- **All Tasks Complete:** +10 points
- **Balanced Work:** +5 points (3+ categories)

#### Weekday vs Weekend Logic
| Aspect | Weekday | Weekend |
|--------|---------|---------|
| Strictness | 1.0 (full penalties) | 0.7 (reduced) |
| Min DSA Hours | 2.0 | 1.5 |
| Min Total Hours | 4.0 | 3.0 |
| DSA Skip Penalty | 50 points | 30 points |

### 3. Planned vs Actual Tracking
- Plan your day in advance
- Log actual hours spent
- System calculates:
  - **Completion percentage** per category
  - **Time deviation** (planned vs actual)
  - **Efficiency score** (0-100)
  - **Personalized recommendations**

### 4. Analytics Dashboard
- **Daily efficiency trend** (last 7 days)
- **Category time distribution** (doughnut chart)
- **Streak tracking** (consecutive productive days)
- **Most skipped task** detection
- **Time leakage analysis** (underutilization vs overworking)
- **Best/worst day** identification

### 5. Smart Recommendations
Based on your performance, the system provides actionable advice:
- "🚨 DSA is your #1 priority. Never skip it."
- "Increase DSA time to at least 2 hours."
- "Don't neglect AI/ML learning - it's key for internships."
- "Try reducing distractions during planned work hours."

## 🛠️ Technical Implementation

### Architecture
```
constraint-productivity-tracker/
├── index.html              # Main UI
├── styles/
│   └── main.css           # Clean, professional styling
├── scripts/
│   ├── config.js          # Constants, constraints, weights
│   ├── storage.js         # LocalStorage operations
│   ├── planner.js         # Task planning logic
│   ├── tracker.js         # Actual time logging
│   ├── efficiency.js      # Scoring algorithm
│   └── analytics.js       # Charts and insights
└── README.md
```

### Tech Stack
- **Frontend:** Vanilla HTML, CSS, JavaScript (no frameworks)
- **Charts:** Chart.js 4.4.0
- **Storage:** LocalStorage (client-side persistence)
- **Modularity:** Separate modules for each concern

### Key Design Decisions

#### 1. Why LocalStorage?
- No backend required - works offline
- Fast and simple for single-user apps
- Perfect for student use case
- Easy data export/import

#### 2. Why Weighted Scoring?
- Not all tasks are equal - DSA matters most for internships
- Partial completion should be rewarded (better than skipping)
- Consistency > intensity (sustainable progress)

#### 3. Why Constraint Enforcement?
- Prevents unrealistic planning
- Teaches time management
- Builds awareness of actual available time

#### 4. Why Weekday/Weekend Logic?
- Weekends allow recovery
- Different expectations for different contexts
- More forgiving scoring on rest days

## 📊 How Efficiency is Calculated

### Step-by-Step Example

**Scenario:** Weekday planning

**Planned Tasks:**
- DSA: 2 hours (planned)
- Python/AI-ML: 1.5 hours (planned)
- College Work: 1 hour (planned)

**Actual Time Logged:**
- DSA: 2.5 hours (125% completion)
- Python/AI-ML: 1 hour (67% completion)
- College Work: 0.5 hours (50% completion)

**Calculation:**

1. **Base Score:**
   ```
   DSA: 125% × 0.40 = 50 (capped at 40)
   Python: 67% × 0.30 = 20
   College: 50% × 0.15 = 7.5
   Web: 0% × 0.10 = 0
   
   Base = 40 + 20 + 7.5 + 0 = 67.5
   ```

2. **Penalties:**
   - Task skip (college work partial): -5
   - Total: -5

3. **Bonuses:**
   - DSA excellence: +10
   - Total: +10

4. **Final Score:**
   ```
   67.5 - 5 + 10 = 72.5 → 73/100
   ```

**Rating:** "Good Progress 👍"

**Recommendations:**
- ✅ Excellent DSA commitment! Keep this up.
- Don't neglect AI/ML learning - it's key for internships.
- Solid performance! Fine-tune your execution.

## 🚀 Usage Instructions

### Getting Started

1. **Open `index.html`** in any modern browser (Chrome, Firefox, Safari, Edge)
2. **Select today's date** (pre-filled by default)
3. **Review fixed blocks** - these are locked and can't be edited

### Planning Your Day

1. Go to **"Plan Day"** tab
2. Select task category (DSA, Python/AI-ML, Web, College)
3. Enter task description
4. Set start and end time (must not conflict with fixed blocks)
5. Click **"Add Task"**
6. System validates:
   - No overlap with fixed blocks
   - No overlap with other tasks
   - Sufficient available time

### Logging Actual Time

1. Go to **"Log Actual"** tab
2. Enter hours spent for each planned task
3. Use **"Quick Log"** for unplanned work
4. Click **"Calculate Today's Score"**
5. View detailed breakdown:
   - Category-wise completion
   - Penalties and bonuses
   - Final score (0-100)
   - Personalized recommendations

### Analyzing Progress

1. Go to **"Analytics"** tab
2. View:
   - 7-day efficiency trend chart
   - Category time distribution
   - Best/worst days
   - Current streak
   - Time leakage insights
3. Export data as JSON (backup/analysis)
4. Reset all data (fresh start)

## 📈 What Success Looks Like

### Score Interpretation
| Score | Rating | Meaning |
|-------|--------|---------|
| 80-100 | Excellent 🎉 | Outstanding discipline and execution |
| 60-79 | Good 👍 | Solid progress, minor improvements needed |
| 40-59 | Needs Improvement ⚠️ | Significant gaps in execution |
| 0-39 | Critical 🚨 | Major strategy reassessment required |

### Streak Milestones
- **3 days:** Consistency bonus unlocked (+15 points)
- **7 days:** Building momentum
- **14 days:** Habit formation
- **30 days:** Sustainable productivity achieved

## 🎓 What I Learned Building This

### 1. Constraint Design is Product Design
- Adding constraints (fixed blocks) actually improves usability
- Limitations force better decision-making
- Real productivity comes from working within limits, not ignoring them

### 2. Scoring Systems Must Be Transparent
- Users need to understand WHY they got a score
- Breaking down scores builds trust
- Recommendations are more valuable than just a number

### 3. Context Matters in Measurement
- Weekday vs weekend scoring acknowledges human nature
- Recovery is part of productivity
- One-size-fits-all metrics fail

### 4. Modular Architecture Scales
- Separating concerns (config, storage, logic) made debugging easy
- Each module has a single responsibility
- Future features (AI prediction) can be added without refactoring

### 5. LocalStorage is Underrated
- No backend complexity
- Instant load times
- Perfect for single-user productivity apps
- JSON export gives data ownership to users

## 🔮 Future Extensions

### Phase 2: AI-Powered Insights
- **Productivity prediction:** "You're likely to skip DSA tomorrow based on patterns"
- **Burnout detection:** "Your scores are declining - consider a rest day"
- **Optimal task scheduling:** ML model suggests best times for different tasks
- **Pattern recognition:** "You work best on Python/AI-ML in the mornings"

### Phase 3: Advanced Features
- Mobile app (React Native)
- Pomodoro timer integration
- Collaborative study sessions
- Academic calendar integration
- Internship application tracking

## 🤝 Contributing

This is a learning project, but suggestions are welcome! If you're a student with similar constraints, feel free to fork and adapt.

## 📝 License

MIT License - feel free to use for personal productivity tracking.

## 🙏 Acknowledgments

- **Chart.js** for beautiful, responsive charts
- **Modern CSS** for clean, professional UI
- **The constraint-based design philosophy** that makes this app actually useful

---

**Built by a student, for students who want to track real productivity, not fake motivation.**

🎯 Focus on execution. 📊 Measure what matters. 🚀 Land that internship.
