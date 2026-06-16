// Global State
let allReleases = [];
let currentFilter = 'all';
let searchQuery = '';
let activeTweetData = null;

// DOM Elements
const skeletonLoader = document.getElementById('skeleton-loader');
const releaseTimeline = document.getElementById('release-timeline');
const emptyState = document.getElementById('empty-state');
const btnRefresh = document.getElementById('btn-refresh');
const refreshIcon = document.getElementById('refresh-icon');
const lastUpdatedTime = document.getElementById('last-updated-time');
const offlineWarning = document.getElementById('offline-warning');
const searchInput = document.getElementById('search-input');
const filterContainer = document.getElementById('filter-container');

// Statistics DOM Elements
const statTotal = document.querySelector('#stat-total .stat-value');
const statFeatures = document.querySelector('#stat-features .stat-value');
const statIssues = document.querySelector('#stat-issues .stat-value');
const statOthers = document.querySelector('#stat-others .stat-value');

// Modal Elements
const tweetModal = document.getElementById('tweet-modal');
const tweetTextarea = document.getElementById('tweet-text');
const charCounter = document.getElementById('char-counter');
const btnCloseModal = document.getElementById('btn-close-modal');
const btnCancelTweet = document.getElementById('btn-cancel-tweet');
const btnPostTweet = document.getElementById('btn-post-tweet');

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    fetchReleases();
    setupEventListeners();
});

// Setup Event Listeners
function setupEventListeners() {
    // Refresh Button
    btnRefresh.addEventListener('click', () => {
        if (!btnRefresh.classList.contains('loading')) {
            fetchReleases();
        }
    });

    // Search Input
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().strip();
        renderTimeline();
    });

    // Filter Buttons
    filterContainer.addEventListener('click', (e) => {
        const targetButton = e.target.closest('.filter-pill');
        if (!targetButton) return;

        // Update active class
        document.querySelectorAll('.filter-pill').forEach(btn => btn.classList.remove('active'));
        targetButton.classList.add('active');

        // Update active filter and render
        currentFilter = targetButton.getAttribute('data-filter');
        renderTimeline();
    });

    // Modal Close Events
    btnCloseModal.addEventListener('click', closeModal);
    btnCancelTweet.addEventListener('click', closeModal);
    tweetModal.addEventListener('click', (e) => {
        if (e.target === tweetModal) {
            closeModal();
        }
    });

    // Textarea Character Counter
    tweetTextarea.addEventListener('input', () => {
        updateCharCounter();
    });

    // Post Tweet Button
    btnPostTweet.addEventListener('click', () => {
        const tweetText = tweetTextarea.value;
        const twitterIntentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}`;
        window.open(twitterIntentUrl, '_blank');
        closeModal();
        showToast('Redirected to Twitter / X!', 'success');
    });
}

// Fetch Release Notes from API
async function fetchReleases() {
    setLoadingState(true);
    
    try {
        const response = await fetch('/api/releases');
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        allReleases = data.releases || [];
        
        // Show offline warning banner if using fallback data
        if (data.fallback) {
            offlineWarning.classList.remove('hidden');
            showToast('Showing cached / fallback data.', 'info');
        } else {
            offlineWarning.classList.add('hidden');
            showToast('Feed refreshed successfully!', 'success');
        }
        
        // Update last refreshed time stamp
        const now = new Date();
        lastUpdatedTime.textContent = `Last refreshed: ${now.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit', second:'2-digit'})}`;
        
        // Compute Statistics and Render
        updateStats();
        renderTimeline();
        
    } catch (error) {
        console.error('Failed to load release notes:', error);
        showToast('Error refreshing release notes.', 'error');
        
        if (allReleases.length === 0) {
            // Display empty state if everything failed
            skeletonLoader.classList.add('hidden');
            releaseTimeline.classList.add('hidden');
            emptyState.classList.remove('hidden');
        }
    } finally {
        setLoadingState(false);
    }
}

// Set loading state in UI
function setLoadingState(isLoading) {
    if (isLoading) {
        btnRefresh.classList.add('loading');
        skeletonLoader.classList.remove('hidden');
        releaseTimeline.classList.add('hidden');
        emptyState.classList.add('hidden');
    } else {
        btnRefresh.classList.remove('loading');
        skeletonLoader.classList.add('hidden');
    }
}

// Update Dashboard Statistics Panel
function updateStats() {
    let totalItems = 0;
    let features = 0;
    let issues = 0;
    let others = 0;

    allReleases.forEach(release => {
        release.items.forEach(item => {
            totalItems++;
            const type = item.type.toLowerCase();
            if (type === 'feature') {
                features++;
            } else if (type === 'issue' || type === 'breaking') {
                issues++;
            } else {
                others++;
            }
        });
    });

    statTotal.textContent = totalItems;
    statFeatures.textContent = features;
    statIssues.textContent = issues;
    statOthers.textContent = others;
}

// Filter and render release timeline
function renderTimeline() {
    releaseTimeline.innerHTML = '';
    let totalVisibleItems = 0;

    allReleases.forEach((release) => {
        // Filter items within this release date
        const filteredItems = release.items.filter(item => {
            // Check category filter
            const matchesCategory = currentFilter === 'all' || item.type.toLowerCase() === currentFilter.toLowerCase();
            
            // Check text search
            const matchesSearch = searchQuery === '' || 
                item.clean_text.toLowerCase().includes(searchQuery) || 
                item.type.toLowerCase().includes(searchQuery) ||
                release.date.toLowerCase().includes(searchQuery);
                
            return matchesCategory && matchesSearch;
        });

        if (filteredItems.length > 0) {
            totalVisibleItems += filteredItems.length;

            // Create Date Group Element
            const dateGroup = document.createElement('div');
            dateGroup.className = 'date-group';

            const dateHeader = document.createElement('div');
            dateHeader.className = 'date-header';
            dateHeader.innerHTML = `<span>${release.date}</span>`;
            dateGroup.appendChild(dateHeader);

            const updatesList = document.createElement('div');
            updatesList.className = 'date-updates-list';

            filteredItems.forEach(item => {
                const updateCard = document.createElement('div');
                updateCard.className = `update-card type-${item.type.toLowerCase()}`;

                // Header section
                const cardHeader = document.createElement('div');
                cardHeader.className = 'card-header';
                cardHeader.innerHTML = `<span class="update-badge">${item.type}</span>`;
                updateCard.appendChild(cardHeader);

                // Body section
                const cardBody = document.createElement('div');
                cardBody.className = 'card-body';
                cardBody.innerHTML = item.content_html;
                updateCard.appendChild(cardBody);

                // Action section
                const cardActions = document.createElement('div');
                cardActions.className = 'card-actions';

                const btnTweet = document.createElement('button');
                btnTweet.className = 'btn btn-tweet-select';
                btnTweet.innerHTML = `<i class="fa-brands fa-x-twitter"></i> Tweet Update`;
                btnTweet.addEventListener('click', () => openTweetModal(release, item));
                
                cardActions.appendChild(btnTweet);
                updateCard.appendChild(cardActions);
                updatesList.appendChild(updateCard);
            });

            dateGroup.appendChild(updatesList);
            releaseTimeline.appendChild(dateGroup);
        }
    });

    // Toggle Empty State Visibility
    if (totalVisibleItems === 0) {
        releaseTimeline.classList.add('hidden');
        emptyState.classList.remove('hidden');
    } else {
        releaseTimeline.classList.remove('hidden');
        emptyState.classList.add('hidden');
    }
}

// Open Tweet Composer Modal
function openTweetModal(release, item) {
    activeTweetData = { release, item };
    
    // Prepare tweet contents
    const hashtags = '#BigQuery #GoogleCloud';
    const link = release.link;
    
    // Max length is 280
    // URL takes 23 chars, hashtags takes 24 chars, boilerplate takes ~35 chars.
    // Let's allocate remaining for description
    const textPrefix = `BigQuery ${item.type} (${release.date}): `;
    const baseLength = textPrefix.length + 26 + hashtags.length + 8; // margins
    const maxDescLen = 280 - baseLength;
    
    let description = item.clean_text;
    if (description.length > maxDescLen) {
        description = description.substring(0, maxDescLen - 3) + '...';
    }
    
    const initialTweetText = `${textPrefix}"${description}"\n\nRead more: ${link}\n${hashtags}`;
    
    tweetTextarea.value = initialTweetText;
    updateCharCounter();
    
    // Show Modal
    tweetModal.classList.remove('hidden');
    tweetTextarea.focus();
}

// Close Tweet Modal
function closeModal() {
    tweetModal.classList.add('hidden');
    activeTweetData = null;
}

// Update character counter in Compose Modal
function updateCharCounter() {
    const textLength = tweetTextarea.value.length;
    charCounter.textContent = `${textLength} / 280`;
    
    if (textLength > 280) {
        charCounter.style.color = '#ef4444'; // Red
        btnPostTweet.disabled = true;
    } else {
        charCounter.style.color = 'var(--text-muted)';
        btnPostTweet.disabled = false;
    }
}

// Toast notification helper
function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let iconClass = 'fa-circle-info';
    if (type === 'success') iconClass = 'fa-circle-check';
    if (type === 'error') iconClass = 'fa-circle-xmark';
    
    toast.innerHTML = `
        <i class="fa-solid ${iconClass}"></i>
        <span>${message}</span>
    `;
    
    container.appendChild(toast);
    
    // Auto-remove toast after 4s
    setTimeout(() => {
        toast.style.animation = 'slideInRight 0.3s reverse';
        setTimeout(() => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        }, 300);
    }, 4000);
}

// Helper string method
String.prototype.strip = function() {
    return this.replace(/^\s+|\s+$/g, '');
};
