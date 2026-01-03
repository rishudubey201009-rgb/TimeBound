// Main initialization and UI control
document.addEventListener('DOMContentLoaded', function() {
    // Set today's date
    const dateInput = document.getElementById('selectedDate');
    dateInput.valueAsDate = new Date();
    
    // Initialize all modules
    Planner.init();
    Tracker.init();
    Analytics.init();
    
    // Tab navigation
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const tabName = this.getAttribute('data-tab');
            
            // Update buttons
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            
            // Update panels
            document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
            document.getElementById(tabName).classList.add('active');
            
            // Refresh content
            if (tabName === 'planner') Planner.refresh();
            if (tabName === 'tracker') Tracker.refresh();
            if (tabName === 'analytics') Analytics.refresh();
        });
    });
    
    // Date navigation
    document.getElementById('prevDay').addEventListener('click', () => {
        const date = new Date(dateInput.value);
        date.setDate(date.getDate() - 1);
        dateInput.valueAsDate = date;
        dateInput.dispatchEvent(new Event('change'));
    });
    
    document.getElementById('nextDay').addEventListener('click', () => {
        const date = new Date(dateInput.value);
        date.setDate(date.getDate() + 1);
        dateInput.valueAsDate = date;
        dateInput.dispatchEvent(new Event('change'));
    });
    
    dateInput.addEventListener('change', function() {
        Planner.refresh();
        Tracker.refresh();
        Analytics.updateQuickStats();
    });
});
