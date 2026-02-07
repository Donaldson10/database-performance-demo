/**
 * Database Performance Optimization Prototype
 * 
 * This application demonstrates the performance impact of different database query strategies:
 * 1. Full Recalculation: Scanning entire dataset and recalculating aggregates (slow)
 * 2. Incremental Updates: Using pre-computed views with only delta processing (fast)
 * 
 * Key Concepts Demonstrated:
 * - Response time measurement using performance.now()
 * - Materialized views vs. on-demand computation
 * - Background job optimization
 * - The importance of sub-second response times for user experience
 */

// Global state
let currentChart = null;
let runHistory = [];
let runCounter = 0;

// DOM Elements
const meterSelect = document.getElementById('meter-select');
const startDate = document.getElementById('start-date');
const endDate = document.getElementById('end-date');
const simulationMode = document.getElementById('simulation-mode');
const loadDataBtn = document.getElementById('load-data-btn');
const responseTimeEl = document.getElementById('response-time');
const recordCountEl = document.getElementById('record-count');
const statusEl = document.getElementById('status');
const aiExplanationEl = document.getElementById('ai-explanation');
const historyBody = document.getElementById('history-body');
const clearHistoryBtn = document.getElementById('clear-history-btn');

// Event Listeners
loadDataBtn.addEventListener('click', loadData);
clearHistoryBtn.addEventListener('click', clearHistory);

/**
 * Main function to load and display data
 * Demonstrates performance measurement and data fetching
 */
async function loadData() {
    // Disable button during loading
    loadDataBtn.disabled = true;
    loadDataBtn.classList.add('loading');
    loadDataBtn.textContent = 'Loading';
    
    // Get form values
    const meter = meterSelect.value;
    const start = startDate.value;
    const end = endDate.value;
    const isSlowMode = simulationMode.checked;
    
    // Determine which mock data file to use
    const dataFile = isSlowMode ? 'mock-data-slow.json' : 'mock-data-fast.json';
    
    try {
        // Start performance measurement
        const startTime = performance.now();
        
        // Simulate network delay based on mode
        const simulatedDelay = isSlowMode ? 2000 : 50;
        await new Promise(resolve => setTimeout(resolve, simulatedDelay));
        
        // Fetch mock data
        const response = await fetch(dataFile);
        
        if (!response.ok) {
            throw new Error('Failed to fetch data');
        }
        
        const data = await response.json();
        
        // End performance measurement
        const endTime = performance.now();
        const responseTime = Math.round(endTime - startTime);
        
        // Display results
        displayResults(data, responseTime, 'Success');
        
        // Update chart
        updateChart(data);
        
        // Generate AI explanation
        generateAIExplanation(responseTime, isSlowMode, data);
        
        // Log to history
        logToHistory(meter, isSlowMode, responseTime, data.records_returned);
        
    } catch (error) {
        console.error('Error loading data:', error);
        displayResults(null, 0, 'Error');
        aiExplanationEl.textContent = `Error: ${error.message}. Please ensure mock data files are accessible.`;
    } finally {
        // Re-enable button
        loadDataBtn.disabled = false;
        loadDataBtn.classList.remove('loading');
        loadDataBtn.textContent = 'Load Data';
    }
}

/**
 * Display performance results in the UI
 */
function displayResults(data, responseTime, status) {
    // Response time with color coding
    responseTimeEl.textContent = `${responseTime}ms`;
    responseTimeEl.className = 'result-value';
    if (responseTime < 100) {
        responseTimeEl.classList.add('fast');
    } else if (responseTime > 1000) {
        responseTimeEl.classList.add('slow');
    }
    
    // Record count
    if (data) {
        recordCountEl.textContent = data.records_returned;
        recordCountEl.className = 'result-value';
    } else {
        recordCountEl.textContent = '-';
    }
    
    // Status
    statusEl.textContent = status;
    statusEl.className = 'result-value';
    if (status === 'Success') {
        statusEl.classList.add('success');
    } else {
        statusEl.classList.add('error');
    }
}

/**
 * Update the Chart.js line chart with new data
 */
function updateChart(data) {
    const ctx = document.getElementById('data-chart').getContext('2d');
    
    // Extract timestamps and consumption values
    const labels = data.data.map(item => {
        const date = new Date(item.timestamp);
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit' });
    });
    
    const values = data.data.map(item => item.consumption_kwh);
    
    // Destroy existing chart if it exists
    if (currentChart) {
        currentChart.destroy();
    }
    
    // Create new chart
    currentChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Energy Consumption (kWh)',
                data: values,
                borderColor: '#667eea',
                backgroundColor: 'rgba(102, 126, 234, 0.1)',
                tension: 0.4,
                fill: true,
                pointRadius: 2,
                pointHoverRadius: 5
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    position: 'top'
                },
                title: {
                    display: true,
                    text: `${data.meter_id} - ${data.date_range.start} to ${data.date_range.end}`
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'kWh'
                    }
                },
                x: {
                    title: {
                        display: true,
                        text: 'Time'
                    },
                    ticks: {
                        maxTicksLimit: 12
                    }
                }
            }
        }
    });
}

/**
 * Generate AI-powered explanation based on performance results
 * 
 * This simulates an AI assistant that explains database performance concepts.
 * In a real system, this could call an LLM API, but here we use rule-based responses
 * to demonstrate responsible AI usage without external dependencies.
 */
function generateAIExplanation(responseTime, isSlowMode, data) {
    let explanation = '';
    
    if (isSlowMode) {
        // Explanation for slow/full recalculation mode
        explanation = `
            <strong>Performance Analysis: Full Recalculation Mode</strong><br><br>
            
            Your query took <strong>${responseTime}ms</strong>, which exceeds the 1-second threshold 
            for good user experience. Here's why:<br><br>
            
            <strong>What Happened:</strong><br>
            • The database performed a full table scan across ${data.metadata.rows_scanned?.toLocaleString() || '2.5 million'} rows<br>
            • All aggregates (sums, averages, counts) were recalculated from scratch<br>
            • No cached or pre-computed data was used<br><br>
            
            <strong>Why This Is Slow:</strong><br>
            • Every query requires scanning historical data back to the meter's installation date<br>
            • CPU and I/O resources are consumed for repetitive calculations<br>
            • As data grows, query time increases linearly<br><br>
            
            <strong>Real-World Impact:</strong><br>
            • Users perceive >1s delays as "slow"<br>
            • Concurrent users multiply the load on the database<br>
            • Dashboard refreshes become frustrating<br><br>
            
            <strong>Solution:</strong> Use incremental updates with materialized views and background jobs.
        `;
    } else {
        // Explanation for fast/incremental mode
        explanation = `
            <strong>Performance Analysis: Incremental Update Mode</strong><br><br>
            
            Excellent! Your query completed in <strong>${responseTime}ms</strong>, well under the 1-second target. 
            Here's how this optimization works:<br><br>
            
            <strong>What Happened:</strong><br>
            • Data was served from a pre-computed materialized view<br>
            • Only delta changes since last background job were calculated<br>
            • Database cache was utilized effectively<br><br>
            
            <strong>Why This Is Fast:</strong><br>
            • Background jobs pre-aggregate data during off-peak hours<br>
            • Query only accesses summary tables, not raw meter readings<br>
            • Materialized views store computed results for instant retrieval<br><br>
            
            <strong>Technical Approach:</strong><br>
            1. <em>Nightly batch jobs</em> process new meter readings<br>
            2. <em>Aggregated tables</em> store hourly/daily summaries<br>
            3. <em>Incremental updates</em> append only new data<br>
            4. <em>Cache layers</em> keep frequently accessed data in memory<br><br>
            
            <strong>Benefits:</strong><br>
            • Sub-100ms response times enable real-time dashboards<br>
            • Database load reduced by 95%+<br>
            • Scalable to millions of users and billions of records<br><br>
            
            <strong>Tradeoff:</strong> Data may be delayed by the background job interval (typically acceptable for analytics).
        `;
    }
    
    aiExplanationEl.innerHTML = explanation;
}

/**
 * Log experiment run to history table
 * Enables comparison of multiple query patterns
 */
function logToHistory(meter, isSlowMode, responseTime, recordCount) {
    runCounter++;
    
    const run = {
        id: runCounter,
        meter: meter,
        mode: isSlowMode ? 'Full Recalculation' : 'Incremental Update',
        responseTime: responseTime,
        recordCount: recordCount,
        timestamp: new Date().toLocaleTimeString()
    };
    
    runHistory.unshift(run); // Add to beginning of array
    
    renderHistory();
}

/**
 * Render history table
 */
function renderHistory() {
    // Clear existing rows
    historyBody.innerHTML = '';
    
    if (runHistory.length === 0) {
        historyBody.innerHTML = `
            <tr class="empty-state">
                <td colspan="6">No experiments run yet</td>
            </tr>
        `;
        return;
    }
    
    // Add rows for each run
    runHistory.forEach(run => {
        const row = document.createElement('tr');
        
        const modeBadgeClass = run.mode === 'Incremental Update' ? 'incremental' : 'full';
        
        row.innerHTML = `
            <td>${run.id}</td>
            <td>${run.meter}</td>
            <td><span class="mode-badge ${modeBadgeClass}">${run.mode}</span></td>
            <td>${run.responseTime}ms</td>
            <td>${run.recordCount}</td>
            <td>${run.timestamp}</td>
        `;
        
        historyBody.appendChild(row);
    });
}

/**
 * Clear experiment history
 */
function clearHistory() {
    if (confirm('Clear all experiment history?')) {
        runHistory = [];
        runCounter = 0;
        renderHistory();
    }
}

/**
 * Initialize the application
 */
function init() {
    console.log('Database Performance Prototype initialized');
    console.log('This demo simulates:');
    console.log('- Full recalculation: ~2000ms response time');
    console.log('- Incremental update: ~50ms response time');
    console.log('');
    console.log('Key learning objectives:');
    console.log('1. Understand performance impact of query strategies');
    console.log('2. Learn about materialized views and incremental updates');
    console.log('3. Experience the importance of sub-second response times');
    console.log('4. See how background jobs enable fast queries');
}

// Run initialization
init();
