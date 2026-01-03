// Planner Module: Task planning with constraint validation
const Planner = {
    currentDate: null,

    init: function() {
        this.currentDate = document.getElementById('selectedDate').value;
        this.setupEventListeners();
        this.refresh();
    },

    setupEventListeners: function() {
        // Add task button
        document.getElementById('addTask').addEventListener('click', () => this.addTask());

        // Auto-calculate duration
        document.getElementById('startTime').addEventListener('change', () => this.updateDuration());
        document.getElementById('endTime').addEventListener('change', () => this.updateDuration());

        // Date change
        document.getElementById('selectedDate').addEventListener('change', (e) => {
            this.currentDate = e.target.value;
            this.refresh();
        });
    },

    refresh: function() {
        this.currentDate = document.getElementById('selectedDate').value;
        this.displayFixedBlocks();
        this.displayPlannedTasks();
        this.updateAvailableTime();
        this.updateDayBadge();
    },

    updateDayBadge: function() {
        const badge = document.getElementById('dayType');
        const isWeekend = ConfigHelper.isWeekend(this.currentDate);
        const dayName = ConfigHelper.getDayName(this.currentDate);
        
        badge.textContent = `${dayName} (${isWeekend ? 'Weekend' : 'Weekday'})`;
        badge.className = `day-badge ${isWeekend ? 'weekend' : 'weekday'}`;
    },

    displayFixedBlocks: function() {
        const container = document.getElementById('fixedBlocks');
        container.innerHTML = '';

        Config.fixedBlocks.forEach(block => {
            const div = document.createElement('div');
            div.className = 'fixed-block';
            div.innerHTML = `
                <span class="time">${block.startTime} - ${block.endTime}</span>
                <span class="label">${block.name}</span>
            `;
            container.appendChild(div);
        });
    },

    displayPlannedTasks: function() {
        const container = document.getElementById('plannedTasks');
        const dateKey = ConfigHelper.getDateKey(this.currentDate);
        const plan = Storage.getPlan(dateKey);

        if (!plan || plan.tasks.length === 0) {
            container.innerHTML = '<div class="empty-state"><p>No tasks planned yet. Start by adding your first task!</p></div>';
            return;
        }

        // Sort tasks by start time
        const sortedTasks = plan.tasks.sort((a, b) => {
            return ConfigHelper.timeToMinutes(a.startTime) - ConfigHelper.timeToMinutes(b.startTime);
        });

        container.innerHTML = '';
        sortedTasks.forEach(task => {
            const div = document.createElement('div');
            div.className = `task-item ${task.category}`;
            
            const categoryInfo = ConfigHelper.getCategoryInfo(task.category);
            
            div.innerHTML = `
                <div class="task-category">${categoryInfo.name}</div>
                <div class="task-info">
                    <div class="task-description">${task.description}</div>
                    <div class="task-time">${task.startTime} - ${task.endTime} (${ConfigHelper.formatDuration(task.duration)})</div>
                </div>
                <div class="task-actions">
                    <button onclick="Planner.removeTask(${task.id})">Remove</button>
                </div>
            `;
            container.appendChild(div);
        });

        this.updatePlanningSummary(plan.tasks);
    },

    updatePlanningSummary: function(tasks) {
        const totalMinutes = tasks.reduce((sum, task) => sum + task.duration, 0);
        const availableMinutes = this.getAvailableMinutes();
        const remainingMinutes = availableMinutes - totalMinutes;

        document.getElementById('totalPlanned').textContent = ConfigHelper.formatDuration(totalMinutes);
        document.getElementById('remainingTime').textContent = ConfigHelper.formatDuration(Math.max(0, remainingMinutes));
    },

    getAvailableMinutes: function() {
        return ConfigHelper.getTotalAvailableMinutes();
    },

    updateAvailableTime: function() {
        const dateKey = ConfigHelper.getDateKey(this.currentDate);
        const plan = Storage.getPlan(dateKey);
        
        const totalAvailable = this.getAvailableMinutes();
        const totalPlanned = plan && plan.tasks ? 
            plan.tasks.reduce((sum, task) => sum + task.duration, 0) : 0;
        
        const remaining = totalAvailable - totalPlanned;
        
        document.getElementById('availableTime').textContent = ConfigHelper.formatDuration(Math.max(0, remaining));
    },

    updateDuration: function() {
        const startTime = document.getElementById('startTime').value;
        const endTime = document.getElementById('endTime').value;

        if (startTime && endTime) {
            const start = ConfigHelper.timeToMinutes(startTime);
            const end = ConfigHelper.timeToMinutes(endTime);
            
            if (end > start) {
                const duration = end - start;
                document.getElementById('duration').value = ConfigHelper.formatDuration(duration);
            } else {
                document.getElementById('duration').value = 'Invalid';
            }
        }
    },

    addTask: function() {
        // Get form values
        const category = document.getElementById('taskCategory').value;
        const description = document.getElementById('taskDescription').value;
        const startTime = document.getElementById('startTime').value;
        const endTime = document.getElementById('endTime').value;

        // Validate
        const error = this.validateTask(category, description, startTime, endTime);
        if (error) {
            this.showError(error);
            return;
        }

        // Calculate duration
        const start = ConfigHelper.timeToMinutes(startTime);
        const end = ConfigHelper.timeToMinutes(endTime);
        const duration = end - start;

        // Create task object
        const task = {
            category: category,
            description: description,
            startTime: startTime,
            endTime: endTime,
            duration: duration
        };

        // Save to storage
        const dateKey = ConfigHelper.getDateKey(this.currentDate);
        Storage.addTaskToPlan(dateKey, task);

        // Refresh display
        this.displayPlannedTasks();
        this.updateAvailableTime();

        // Clear form
        this.clearForm();
        this.showError('');
    },

    validateTask: function(category, description, startTime, endTime) {
        // Check required fields
        if (!category) return 'Please select a task category';
        if (!description.trim()) return 'Please enter a task description';
        if (!startTime) return 'Please enter start time';
        if (!endTime) return 'Please enter end time';

        // Check time validity
        const start = ConfigHelper.timeToMinutes(startTime);
        const end = ConfigHelper.timeToMinutes(endTime);

        if (end <= start) {
            return 'End time must be after start time';
        }

        // Check for conflicts with fixed blocks
        const conflict = ConfigHelper.hasTimeConflict(startTime, endTime);
        if (conflict.conflict) {
            return `Time conflicts with fixed block: ${conflict.block.name}`;
        }

        // Check for overlap with existing tasks
        const dateKey = ConfigHelper.getDateKey(this.currentDate);
        const plan = Storage.getPlan(dateKey);

        if (plan && plan.tasks) {
            for (let task of plan.tasks) {
                const taskStart = ConfigHelper.timeToMinutes(task.startTime);
                const taskEnd = ConfigHelper.timeToMinutes(task.endTime);

                if ((start < taskEnd && end > taskStart)) {
                    return `Time overlaps with existing task: ${task.description}`;
                }
            }
        }

        // Check available time
        const duration = end - start;
        const availableMinutes = this.getAvailableMinutes();
        const plannedMinutes = plan && plan.tasks ? 
            plan.tasks.reduce((sum, task) => sum + task.duration, 0) : 0;
        
        if (plannedMinutes + duration > availableMinutes) {
            return `Not enough available time. You have ${ConfigHelper.formatDuration(availableMinutes - plannedMinutes)} remaining.`;
        }

        return null;
    },

    removeTask: function(taskId) {
        const dateKey = ConfigHelper.getDateKey(this.currentDate);
        Storage.removeTaskFromPlan(dateKey, taskId);
        this.displayPlannedTasks();
        this.updateAvailableTime();
    },

    clearForm: function() {
        document.getElementById('taskCategory').value = '';
        document.getElementById('taskDescription').value = '';
        document.getElementById('startTime').value = '';
        document.getElementById('endTime').value = '';
        document.getElementById('duration').value = '';
    },

    showError: function(message) {
        const errorDiv = document.getElementById('plannerError');
        if (message) {
            errorDiv.textContent = message;
            errorDiv.classList.add('show');
        } else {
            errorDiv.textContent = '';
            errorDiv.classList.remove('show');
        }
    }
};
