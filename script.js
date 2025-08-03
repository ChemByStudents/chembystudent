// Global variables
let currentUser = null;
let isAuthenticated = false;
let pendingUser = null;
let adminVerified = false;

// Admin credentials (in a real app, this would be on a server)
const adminCredentials = {
    'Lohith': 'adminclub101',
    'Nitin': 'adminclub102',
    'Dhanunjay': 'adminclub103',
    'Praveen': 'adminclub104',
};

// Content storage - IndexedDB
let uploadedTopics = [];
let db = null;
const DB_NAME = 'ChemByStudentsDB';
const DB_VERSION = 1;
const STORE_NAME = 'videos';

// User storage
let users = JSON.parse(localStorage.getItem('users')) || [];

// Doubts & Answers Logic
let doubts = JSON.parse(localStorage.getItem('doubts')) || [];

function saveDoubts() {
    localStorage.setItem('doubts', JSON.stringify(doubts));
}

function renderDoubts() {
    const doubtsList = document.getElementById('doubtsList');
    if (!doubtsList) return;
    doubtsList.innerHTML = '';
    if (doubts.length === 0) {
        doubtsList.innerHTML = '<p style="color:#888;text-align:center;">No doubts have been posted yet. Be the first to ask a question!</p>';
        return;
    }
    doubts.slice().reverse().forEach(doubt => {
        const doubtCard = document.createElement('div');
        doubtCard.className = 'doubt-card';
        doubtCard.innerHTML = `
            <div class="doubt-meta">Asked by <strong>${doubt.author}</strong> on ${doubt.date}</div>
            <div class="doubt-question">${escapeHTML(doubt.text)}</div>
            <div class="answers-list" id="answers-${doubt.id}">
                ${doubt.answers && doubt.answers.length > 0 ? doubt.answers.map(a => `
                    <div class="answer-card">
                        <div class="answer-meta">Answered by <strong>${a.author}</strong> on ${a.date}</div>
                        <div class="answer-text">${escapeHTML(a.text)}</div>
                    </div>
                `).join('') : '<div style="color:#aaa;">No answers yet.</div>'}
            </div>
            <form class="answer-form" data-doubt-id="${doubt.id}">
                <textarea placeholder="Write your answer..." rows="2" required></textarea>
                <button type="submit" class="btn btn-primary">Reply</button>
            </form>
        `;
        doubtsList.appendChild(doubtCard);
    });
    // Attach answer form handlers
    document.querySelectorAll('.answer-form').forEach(form => {
        form.addEventListener('submit', function(e) {
            e.preventDefault();
            if (!currentUser) {
                alert('You must be logged in to reply.');
                return;
            }
            const doubtId = this.getAttribute('data-doubt-id');
            const answerText = this.querySelector('textarea').value.trim();
            if (!answerText) return;
            const doubt = doubts.find(d => d.id == doubtId);
            if (!doubt) return;
            if (!doubt.answers) doubt.answers = [];
            doubt.answers.push({
                author: currentUser.name || currentUser.username,
                text: answerText,
                date: new Date().toLocaleString()
            });
            saveDoubts();
            renderDoubts();
        });
    });
}

function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, function(tag) {
        const charsToReplace = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        };
        return charsToReplace[tag] || tag;
    });
}

// Initialize IndexedDB
function initDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        
        request.onerror = () => {
            console.error('Error opening IndexedDB:', request.error);
            reject(request.error);
        };
        
        request.onsuccess = () => {
            db = request.result;
            console.log('IndexedDB opened successfully');
            resolve(db);
        };
        
        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            
            // Create videos store
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
                store.createIndex('title', 'title', { unique: false });
                store.createIndex('category', 'category', { unique: false });
                store.createIndex('author', 'author', { unique: false });
                console.log('IndexedDB store created');
            }
        };
    });
}

// Check authentication on page load
document.addEventListener('DOMContentLoaded', async () => {
    try {
        await initDB();
    checkAuthentication();
        await loadUploadedTopics();
    } catch (error) {
        console.error('Failed to initialize database:', error);
        alert('Failed to initialize video storage. Please refresh the page.');
    }
    
    // Add upload form event listener
    const uploadForm = document.querySelector('.upload-form');
    if (uploadForm) {
        uploadForm.addEventListener('submit', handleUploadFormSubmission);
        console.log('Upload form event listener attached');
    } else {
        console.log('Upload form not found');
    }
    
    window.openAdminVerifyModal = openAdminVerifyModal;
    window.closeAdminVerifyModal = closeAdminVerifyModal;
    renderDoubts();
    const doubtForm = document.getElementById('doubtForm');
    if (doubtForm) {
        doubtForm.addEventListener('submit', function(e) {
            e.preventDefault();
            if (!currentUser) {
                alert('You must be logged in to post a doubt.');
                return;
            }
            const doubtText = document.getElementById('doubtText').value.trim();
            if (!doubtText) return;
            const newDoubt = {
                id: Date.now(),
                text: doubtText,
                author: currentUser.name || currentUser.username,
                date: new Date().toLocaleString(),
                answers: []
            };
            doubts.push(newDoubt);
            saveDoubts();
            renderDoubts();
            doubtForm.reset();
        });
    }

    // If adminVerified flag is set, allow admin signup
    if (localStorage.getItem('adminVerified') === 'true') {
        adminVerified = true;
        // Optionally, scroll to signup form
        if (window.location.hash === '#signup') {
            const signupForm = document.getElementById('signupForm');
            if (signupForm) signupForm.scrollIntoView({ behavior: 'smooth' });
        }
    }
    
    // Debug: Check if there are any videos in IndexedDB
    console.log('=== DEBUG: Video Check ===');
    console.log('uploadedTopics variable:', uploadedTopics);
    console.log('Student videos grid element:', document.getElementById('studentVideosGrid'));
    
    // Add test function to window for debugging
    window.createTestVideo = async function() {
        try {
            // Create a simple test video data (small base64 video)
            const testVideoData = new Uint8Array([
                0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6F, 0x6D,
                0x00, 0x00, 0x02, 0x00, 0x69, 0x73, 0x6F, 0x6D, 0x69, 0x73, 0x6F, 0x32,
                0x61, 0x76, 0x63, 0x31, 0x6D, 0x70, 0x34, 0x31
            ]);
            
        const testTopic = {
            id: Date.now(),
            title: 'Test Chemistry Video',
            category: 'chemical-reactions',
            content: 'This is a test video to check if video functionality is working properly.',
            author: 'Test Admin',
            date: new Date().toLocaleDateString(),
                fileName: 'test-video.mp4',
                fileSize: testVideoData.length,
                fileType: 'video/mp4',
                videoData: testVideoData.buffer
            };
            
            // Save to IndexedDB
            if (db) {
                const transaction = db.transaction([STORE_NAME], 'readwrite');
                const store = transaction.objectStore(STORE_NAME);
                const request = store.add(testTopic);
                
                request.onsuccess = () => {
                    console.log('Test video saved to IndexedDB');
        uploadedTopics.push(testTopic);
                    alert('Test video created! Check the Our Videos section.');
                };
                
                request.onerror = () => {
                    console.error('Error saving test video:', request.error);
                    alert('Error creating test video. Please try again.');
                };
            } else {
                alert('Database not initialized. Please refresh the page.');
            }
        } catch (error) {
            console.error('Error creating test video:', error);
            alert('Error creating test video. Please try again.');
        }
    };

    // Add function to check uploaded videos
    window.checkUploadedVideos = async function() {
        try {
            const videos = await loadVideos();
            console.log('Uploaded videos from IndexedDB:', videos);
            alert(`Found ${videos.length} uploaded videos in IndexedDB`);
            return videos;
        } catch (error) {
            console.error('Error checking uploaded videos:', error);
            alert('Error checking videos. Please try again.');
            return [];
        }
    };

    // Add function to test upload modal
    window.testUploadModal = function() {
        console.log('Testing upload modal...');
        console.log('Current user:', currentUser);
        console.log('Is authenticated:', isAuthenticated);
        console.log('Is admin:', currentUser ? currentUser.isAdmin : 'No user');
        
        // Check if upload modal exists
        const modal = document.getElementById('uploadModal');
        console.log('Upload modal found:', modal);
        
        if (!modal) {
            alert('Upload modal not found in HTML! This is the problem.');
            return;
        }
        
        if (!currentUser) {
            alert('No user logged in. Please login first.');
            return;
        }
        
        if (!currentUser.isAdmin) {
            alert('User is not an admin. Current role: ' + (currentUser.isAdmin ? 'Admin' : 'Student'));
            return;
        }
        
        openUploadModal();
        alert('Upload modal should be open now. Check if you can see the form.');
    };

    // Add function to remove test videos
    window.removeTestVideos = async function() {
        try {
            const videos = await loadVideos();
            const originalLength = videos.length;
            
            const filteredVideos = videos.filter(topic => 
            !topic.title.toLowerCase().includes('test') && 
            !topic.title.toLowerCase().includes('test video') &&
            !topic.title.toLowerCase().includes('test chemistry')
        );
        
            if (filteredVideos.length < originalLength) {
                // Clear all videos and add back only non-test videos
                if (db) {
                    const transaction = db.transaction([STORE_NAME], 'readwrite');
                    const store = transaction.objectStore(STORE_NAME);
                    
                    // Clear all videos
                    const clearRequest = store.clear();
                    clearRequest.onsuccess = () => {
                        // Add back only non-test videos
                        let addedCount = 0;
                        filteredVideos.forEach(video => {
                            const addRequest = store.add(video);
                            addRequest.onsuccess = () => {
                                addedCount++;
                                if (addedCount === filteredVideos.length) {
                                    console.log('Test videos removed from IndexedDB');
                                    alert(`Removed ${originalLength - filteredVideos.length} test video(s)!`);
                                }
                            };
                        });
                    };
                }
        } else {
            alert('No test videos found to remove.');
            }
        } catch (error) {
            console.error('Error removing test videos:', error);
            alert('Error removing test videos. Please try again.');
        }
    };

    // Initialize upload functionality
    document.addEventListener('DOMContentLoaded', function() {
        initializeUploadSystem();
    });

    // Upload system initialization
    function initializeUploadSystem() {
        console.log('Initializing upload system...');
        
        // Set up admin upload button
        const adminUploadBtn = document.getElementById('adminUploadBtn');
        if (adminUploadBtn) {
            console.log('Admin upload button found');
            adminUploadBtn.addEventListener('click', handleAdminUploadClick);
        } else {
            console.log('Admin upload button not found');
        }
        
        // Set up video upload form
        const videoUploadForm = document.getElementById('videoUploadForm');
        if (videoUploadForm) {
            console.log('Video upload form found');
            videoUploadForm.addEventListener('submit', handleVideoUploadSubmit);
        } else {
            console.log('Video upload form not found');
        }
    }

    // Handle admin upload button click
    function handleAdminUploadClick(e) {
        e.preventDefault();
        console.log('=== ADMIN UPLOAD BUTTON CLICKED ===');
        
        if (!currentUser) {
            alert('Please login first to upload videos.');
            return;
        }
        
        if (!currentUser.isAdmin) {
            alert('Only administrators can upload videos.');
            return;
        }
        
        openVideoUploadModal();
    }

    // Open video upload modal
    function openVideoUploadModal() {
        console.log('Opening video upload modal...');
        const modal = document.getElementById('videoUploadModal');
        const adminNameSpan = document.getElementById('uploadAdminName');
        
        if (!modal) {
            console.error('Video upload modal not found!');
            alert('Error: Upload modal not found. Please refresh the page.');
            return;
        }
        
        // Set admin name
        if (adminNameSpan && currentUser) {
            adminNameSpan.textContent = currentUser.name || currentUser.username;
        }
        
        modal.style.display = 'block';
        document.body.style.overflow = 'hidden';
        console.log('Video upload modal opened successfully');
    }

    // Close video upload modal
    function closeVideoUploadModal() {
        const modal = document.getElementById('videoUploadModal');
        if (modal) {
            modal.style.display = 'none';
            document.body.style.overflow = 'auto';
            
            // Reset form
            const form = document.getElementById('videoUploadForm');
            if (form) {
                form.reset();
            }
        }
    }

    // Handle video upload form submission
    function handleVideoUploadSubmit(e) {
        e.preventDefault();
        console.log('=== VIDEO UPLOAD FORM SUBMITTED ===');
        
        if (!currentUser || !currentUser.isAdmin) {
            alert('You must be logged in as an administrator to upload videos.');
            return;
        }
        
        const title = document.getElementById('videoTitle').value.trim();
        const category = document.getElementById('videoCategory').value;
        const description = document.getElementById('videoDescription').value.trim();
        const videoFile = document.getElementById('videoFile').files[0];
        
        console.log('Form data:', { title, category, description, hasFile: !!videoFile });
        
        // Validate form
        if (!title) {
            alert('Please enter a video title.');
            return;
        }
        
        if (!category) {
            alert('Please select a category.');
            return;
        }
        
        if (!description) {
            alert('Please enter a video description.');
            return;
        }
        
        if (!videoFile) {
            alert('Please select a video file.');
            return;
        }
        
        // Check file type
        if (!videoFile.type.startsWith('video/')) {
            alert('Please select a valid video file.');
            return;
        }
        
        // Check file size (50MB limit)
        if (videoFile.size > 50 * 1024 * 1024) {
            alert('Video file size must be less than 50MB.');
            return;
        }
        
        // Process video upload
        processVideoUpload(title, category, description, videoFile);
    }

    // Process video upload to IndexedDB
    async function processVideoUpload(title, category, description, videoFile) {
        console.log('Processing video upload to IndexedDB...');
        
        if (!db) {
            alert('Database not initialized. Please refresh the page.');
            return;
        }
        
        try {
            // Read the video file as ArrayBuffer
            const arrayBuffer = await videoFile.arrayBuffer();
            
            // Create video object with actual video data
            const newVideo = {
                id: Date.now(),
                title: title,
                category: category,
                content: description,
                author: currentUser.name || currentUser.username,
                date: new Date().toLocaleDateString(),
                fileName: videoFile.name,
                fileSize: videoFile.size,
                fileType: videoFile.type,
                videoData: arrayBuffer // Store the actual video file
            };
            
            console.log('Video object created:', newVideo.title, newVideo.fileName);
            
            // Save to IndexedDB
            const transaction = db.transaction([STORE_NAME], 'readwrite');
            const store = transaction.objectStore(STORE_NAME);
            const request = store.add(newVideo);
            
            request.onsuccess = () => {
                console.log('Video saved successfully to IndexedDB');
                uploadedTopics.push(newVideo);
                
                // Close modal and show success message
                closeVideoUploadModal();
                alert(`Video "${title}" uploaded successfully! It's now available in the Our Videos section.`);
            };
            
            request.onerror = () => {
                console.error('Error saving video to IndexedDB:', request.error);
                alert('Error saving video. Please try again.');
            };
            
        } catch (error) {
            console.error('Error processing video upload:', error);
            alert('Error processing video file. Please try again.');
        }
    }

    // Make functions globally accessible
    window.openVideoUploadModal = openVideoUploadModal;
    window.closeVideoUploadModal = closeVideoUploadModal;
    window.processVideoUpload = processVideoUpload;
    
    // Function to clear IndexedDB and start fresh
    window.clearVideoStorage = async function() {
        if (confirm('This will delete all uploaded videos. Are you sure?')) {
            try {
                if (db) {
                    const transaction = db.transaction([STORE_NAME], 'readwrite');
                    const store = transaction.objectStore(STORE_NAME);
                    const clearRequest = store.clear();
                    
                    clearRequest.onsuccess = () => {
                        // Update the global variable
                        window.uploadedTopics = [];
                        alert('All videos have been cleared from IndexedDB.');
                        console.log('Video storage cleared from IndexedDB');
                    };
                    
                    clearRequest.onerror = () => {
                        console.error('Error clearing videos:', clearRequest.error);
                        alert('Error clearing videos. Please try again.');
                    };
                } else {
                    alert('Database not initialized. Please refresh the page.');
                }
            } catch (error) {
                console.error('Error clearing video storage:', error);
                alert('Error clearing videos. Please try again.');
            }
        }
    };
    
    // Function to check IndexedDB usage
    window.checkStorageUsage = async function() {
        try {
            const videos = await loadVideos();
            let totalSize = 0;
            
            videos.forEach(video => {
                if (video.videoData) {
                    totalSize += video.videoData.byteLength;
                }
            });
            
            const maxSize = 50 * 1024 * 1024; // 50MB limit for IndexedDB
            const usagePercent = (totalSize / maxSize) * 100;
            
            console.log('IndexedDB storage usage:', {
                videosCount: videos.length,
                storageSize: (totalSize / 1024 / 1024).toFixed(2) + ' MB',
                maxSize: (maxSize / 1024 / 1024).toFixed(2) + ' MB',
                usagePercent: usagePercent.toFixed(2) + '%'
            });
            
            alert(`IndexedDB Storage Usage:\nVideos: ${videos.length}\nSize: ${(totalSize / 1024 / 1024).toFixed(2)} MB\nUsage: ${usagePercent.toFixed(2)}%`);
            
            if (usagePercent > 80) {
                alert('Warning: Storage is getting full! Consider clearing some videos.');
            }
        } catch (error) {
            console.error('Error checking storage usage:', error);
            alert('Error checking storage usage. Please try again.');
        }
    };

    // Test function to check if everything is working
    window.testUploadSystem = function() {
        console.log('=== TESTING UPLOAD SYSTEM ===');
        
        // Check if user is logged in
        console.log('Current user:', currentUser);
        console.log('Is authenticated:', isAuthenticated);
        console.log('Is admin:', currentUser ? currentUser.isAdmin : 'No user');
        
        // Check if elements exist
        const adminUploadBtn = document.getElementById('adminUploadBtn');
        const videoUploadModal = document.getElementById('videoUploadModal');
        const videoUploadForm = document.getElementById('videoUploadForm');
        
        console.log('Admin upload button:', adminUploadBtn);
        console.log('Video upload modal:', videoUploadModal);
        console.log('Video upload form:', videoUploadForm);
        
        if (!currentUser) {
            alert('Please login first as an admin.');
            return;
        }
        
        if (!currentUser.isAdmin) {
            alert('You need to be an admin to test this.');
            return;
        }
        
        if (!adminUploadBtn) {
            alert('Upload button not found!');
            return;
        }
        
        if (!videoUploadModal) {
            alert('Upload modal not found!');
            return;
        }
        
        if (!videoUploadForm) {
            alert('Upload form not found!');
            return;
        }
        
        alert('All elements found! Clicking upload button...');
        adminUploadBtn.click();
    };
});

// Authentication functions
function checkAuthentication() {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        isAuthenticated = true;
        showMainContent();
        updateUserProfile();
    } else {
        showAuthOverlay();
    }
}

function showAuthOverlay() {
    document.getElementById('authOverlay').style.display = 'flex';
    document.body.classList.remove('authenticated');
}

function hideAuthOverlay() {
    document.getElementById('authOverlay').style.display = 'none';
    document.body.classList.add('authenticated');
}

function showMainContent() {
    hideAuthOverlay();
    updateUserProfile();
}

function updateUserProfile() {
    if (currentUser) {
        const userProfile = document.getElementById('userProfile');
        const userAvatar = document.getElementById('userAvatar');
        const userName = document.getElementById('userName');
        const userRole = document.getElementById('userRole');
        
        userProfile.style.display = 'flex';
        const userInitialAvatar = document.getElementById('userInitialAvatar');
        // Show initial avatar for all users (both students and admins)
        if (userInitialAvatar) {
            userInitialAvatar.textContent = (currentUser.name || currentUser.username || 'U')[0].toUpperCase();
            userInitialAvatar.style.display = 'flex';
        }
        if (userAvatar) userAvatar.style.display = 'none';
        userAvatar.src = currentUser.avatar || 'https://via.placeholder.com/40';
        userName.textContent = currentUser.name || currentUser.username;
        
        // Display user role
        if (currentUser.isAdmin) {
            userRole.textContent = 'Admin';
            userRole.style.color = '#000000';
            userRole.style.fontWeight = '600';
        } else {
            userRole.textContent = 'Student';
            userRole.style.color = '#666666';
            userRole.style.fontWeight = '400';
        }

        const adminUploadSection = document.getElementById('adminUploadSection');
        if (currentUser.isAdmin) {
            if (adminUploadSection) adminUploadSection.style.display = 'block';
        } else {
            if (adminUploadSection) adminUploadSection.style.display = 'none';
        }
        

    }
}

// Form switching functions
function showSignup() {
    document.getElementById('loginForm').style.display = 'none';
    document.getElementById('signupForm').style.display = 'block';
}

function showLogin() {
    document.getElementById('loginForm').style.display = 'block';
    document.getElementById('signupForm').style.display = 'none';
}

// Login form handler
document.getElementById('loginForm').addEventListener('submit', function(e) {
    e.preventDefault();
    
    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;
    const loginAsAdmin = document.getElementById('loginIsAdmin').checked;
    
    // Check if it's an admin login (case-insensitive)
    const adminKey = Object.keys(adminCredentials).find(key => key.toLowerCase() === username.toLowerCase());
    if (adminKey && adminCredentials[adminKey] === password) {
        // Admin credentials are correct, but check if "Login as admin" is checked
        if (loginAsAdmin) {
            currentUser = {
                username: adminKey,
                name: adminKey,
                isAdmin: true,
                avatar: 'https://via.placeholder.com/40'
            };
            authenticateUser(currentUser);
        } else {
            alert('Please check "Login as admin" to access admin privileges.');
        }
        return;
    }
    
    // Check regular user login (case-insensitive username)
    const user = users.find(u => u.username.toLowerCase() === username.toLowerCase() && u.password === password);
    if (user) {
        // If user checked "Login as admin" but is not an admin
        if (loginAsAdmin && !user.isAdmin) {
            alert('You do not have admin privileges. Please contact an administrator.');
            return;
        }
        // Ensure isAdmin is always set (default to false)
        if (typeof user.isAdmin === 'undefined') user.isAdmin = false;
        currentUser = user;
        authenticateUser(currentUser);
    } else {
        alert('Invalid username or password. Please try again.');
    }
});

function openAdminVerifyModal() {
    document.getElementById('adminVerifyModal').style.display = 'block';
    document.body.style.overflow = 'hidden';
    document.getElementById('adminVerifyError').style.display = 'none';
    document.getElementById('adminVerifyForm').reset();
}

function closeAdminVerifyModal() {
    document.getElementById('adminVerifyModal').style.display = 'none';
    document.body.style.overflow = 'auto';
}

document.getElementById('adminVerifyForm').addEventListener('submit', function(e) {
    e.preventDefault();
    const username = document.getElementById('verifyAdminUsername').value.trim();
    const password = document.getElementById('verifyAdminPassword').value;
    // Case-insensitive username check
    const adminKey = Object.keys(adminCredentials).find(key => key.toLowerCase() === username.toLowerCase());
    if (adminKey && adminCredentials[adminKey] === password) {
        adminVerified = true;
        closeAdminVerifyModal();
        document.getElementById('adminVerifyError').style.display = 'none';
        alert('Admin verified! You can now sign up as an admin.');
    } else {
        adminVerified = false;
        document.getElementById('adminVerifyError').textContent = 'Invalid admin username or password.';
        document.getElementById('adminVerifyError').style.display = 'block';
    }
});

// Signup form handler
document.getElementById('signupForm').addEventListener('submit', function(e) {
    e.preventDefault();
    
    const username = document.getElementById('signupUsername').value;
    const password = document.getElementById('signupPassword').value;
    const confirmPassword = document.getElementById('signupConfirmPassword').value;
    // Admin signup is only allowed if adminVerified is true
    const isAdmin = adminVerified === true;
    
    console.log('Signup attempt:', { username, password: '***', confirmPassword: '***', isAdmin });
    
    // Validation
    if (password !== confirmPassword) {
        alert('Passwords do not match!');
        return;
    }
    
    if (password.length < 6) {
        alert('Password must be at least 6 characters long!');
        return;
    }
    
    // Check if user already exists
    if (users.find(u => u.username === username)) {
        alert('Username already exists!');
        return;
    }
    
    // If user wants to sign up as admin but hasn't verified, block
    if (adminVerified && !isAdmin) {
        alert('Please verify your admin credentials first.');
        return;
    }
    
    // Create and authenticate user immediately
    const newUser = {
        username: username,
        password: password,
        isAdmin: isAdmin || false // Always set isAdmin, default to false
    };
    
    console.log('Creating new user:', { username: newUser.username, isAdmin: newUser.isAdmin });
    
    users.push(newUser);
    localStorage.setItem('users', JSON.stringify(users));
    authenticateUser(newUser);
    adminVerified = false;
    localStorage.removeItem('adminVerified');
    
    console.log('Signup successful!');
});

// Authentication helper
function authenticateUser(user) {
    currentUser = user;
    isAuthenticated = true;
    localStorage.setItem('currentUser', JSON.stringify(user));
    showMainContent();
}

// Logout function
function logout() {
    currentUser = null;
    isAuthenticated = false;
    localStorage.removeItem('currentUser');
    showAuthOverlay();
    
    // Reset forms
    document.getElementById('loginForm').reset();
    document.getElementById('signupForm').reset();
    showLogin();
}

// Mobile Navigation Toggle
const hamburger = document.querySelector('.hamburger');
const navMenu = document.querySelector('.nav-menu');

hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('active');
    navMenu.classList.toggle('active');
});

// Close mobile menu when clicking on a link
document.querySelectorAll('.nav-link').forEach(n => n.addEventListener('click', () => {
    hamburger.classList.remove('active');
    navMenu.classList.remove('active');
}));

// Smooth scrolling for navigation links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        const href = this.getAttribute('href');
        // Only scroll if href is not just "#" and is a valid selector
        if (href && href.length > 1 && document.querySelector(href)) {
            e.preventDefault();
            const target = document.querySelector(href);
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        }
    });
});

// Navbar background change on scroll
window.addEventListener('scroll', () => {
    const navbar = document.querySelector('.navbar');
    if (window.scrollY > 100) {
        navbar.style.background = 'rgba(255, 255, 255, 0.98)';
        navbar.style.boxShadow = '0 2px 20px rgba(0, 0, 0, 0.1)';
    } else {
        navbar.style.background = 'rgba(255, 255, 255, 0.95)';
        navbar.style.boxShadow = 'none';
    }
});

// Admin authentication state
let isAdminLoggedIn = false;

// Modal functionality
function openLoginModal() {
    if (!isAuthenticated) {
        alert('Please login to your account first.');
        return;
    }
    
    if (!currentUser.isAdmin) {
        alert('Only administrators can upload content.');
        return;
    }
    
    isAdminLoggedIn = true;
    const modal = document.getElementById('uploadModal');
    modal.style.display = 'block';
    document.body.style.overflow = 'hidden';
}

function closeLoginModal() {
    const modal = document.getElementById('loginModal');
    modal.style.display = 'none';
    document.body.style.overflow = 'auto';
}

function openUploadModal() {
    console.log('=== OPENING UPLOAD MODAL ===');
    console.log('isAuthenticated:', isAuthenticated);
    console.log('currentUser:', currentUser);
    console.log('isAdmin:', currentUser ? currentUser.isAdmin : 'No user');
    
    if (!isAuthenticated) {
        alert('Please login to your account first.');
        return;
    }
    
    if (!currentUser.isAdmin) {
        alert('Only administrators can upload content.');
        return;
    }
    
    isAdminLoggedIn = true;
    const modal = document.getElementById('uploadModal');
    console.log('Upload modal element:', modal);
    
    if (!modal) {
        console.error('Upload modal not found!');
        alert('Error: Upload modal not found. Please refresh the page.');
        return;
    }
    
    const adminNameElement = document.getElementById('adminName');
    
    // Set the admin name in the modal
    if (adminNameElement) {
        adminNameElement.textContent = currentUser.name || currentUser.username;
    }
    
    modal.style.display = 'block';
    document.body.style.overflow = 'hidden';
    console.log('Upload modal opened successfully');
    
    // Add manual button click handler as backup
    const uploadButton = modal.querySelector('button[type="submit"]');
    if (uploadButton) {
        uploadButton.onclick = function(e) {
            e.preventDefault();
            console.log('Upload button clicked manually');
            handleUploadFormSubmission(e);
        };
        console.log('Manual upload button handler attached');
    }
}

function closeUploadModal() {
    const modal = document.getElementById('uploadModal');
    modal.style.display = 'none';
    document.body.style.overflow = 'auto';
}

// Close modal when clicking outside
window.addEventListener('click', (e) => {
    const uploadModal = document.getElementById('uploadModal');
    const loginModal = document.getElementById('loginModal');
    const topicDetailsModal = document.getElementById('topicDetailsModal');
    if (e.target === uploadModal) {
        closeUploadModal();
    }
    if (e.target === loginModal) {
        closeLoginModal();
    }
    if (e.target === topicDetailsModal) {
        closeTopicDetailsModal();
    }
});

// Close modal with Escape key
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeUploadModal();
        closeLoginModal();
        closeTopicDetailsModal();
    }
});

// Handle upload form submission function
function handleUploadFormSubmission(e) {
    e.preventDefault();
    
    console.log('=== UPLOAD FORM DEBUG ===');
    console.log('Upload form submitted');
    console.log('isAuthenticated:', isAuthenticated);
    console.log('currentUser:', currentUser);
    console.log('Form elements found:', {
        title: document.getElementById('topicTitle'),
        category: document.getElementById('topicCategory'),
        content: document.getElementById('topicContent'),
        file: document.getElementById('topicFile')
    });
    
    if (!isAuthenticated || !currentUser.isAdmin) {
        alert('You must be logged in as an administrator to upload content.');
        return;
    }
    
    const title = document.getElementById('topicTitle').value.trim();
    const category = document.getElementById('topicCategory').value;
    const content = document.getElementById('topicContent').value.trim();
    const files = document.getElementById('topicFile').files;
    
    console.log('Form values:', {
        title: title,
        category: category,
        content: content,
        filesCount: files.length
    });
    
    // Validate form fields
    if (!title) {
        alert('Please enter a video title.');
        return;
    }
    
    if (!category) {
        alert('Please select a category.');
        return;
    }
    
    if (!content) {
        alert('Please enter a video description.');
        return;
    }
    
    // Create new topic object
    const newTopic = {
        id: Date.now(),
        title: title,
        category: category,
        content: content,
        author: currentUser.name || currentUser.username,
        date: new Date().toLocaleDateString(),
        files: []
    };
    
    // Handle file uploads
    if (files.length > 0) {
        let filesProcessed = 0;
        const totalFiles = files.length;
        
        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            const reader = new FileReader();
            
            reader.onload = function(e) {
                const fileData = {
                    name: file.name,
                    type: file.type,
                    size: file.size,
                    data: e.target.result
                };
                console.log('File processed:', fileData.name, fileData.type); // Debug log
                newTopic.files.push(fileData);
                
                filesProcessed++;
                
                // When all files are processed, save the topic
                if (filesProcessed === totalFiles) {
                    saveAndDisplayTopic(newTopic);
                }
            };
            
            reader.onerror = function() {
                alert(`Error reading file: ${file.name}`);
                filesProcessed++;
                if (filesProcessed === totalFiles) {
                    saveAndDisplayTopic(newTopic);
                }
            };
            
            if (file.type.startsWith('video/')) {
                reader.readAsDataURL(file);
            } else {
                reader.readAsText(file);
            }
        }
    } else {
        // No files, save immediately
        saveAndDisplayTopic(newTopic);
    }
}

// Function to save and display the topic to IndexedDB
async function saveAndDisplayTopic(newTopic) {
    console.log('Saving topic to IndexedDB:', newTopic);
    
    if (!db) {
        alert('Database not initialized. Please refresh the page.');
        return;
    }
    
    try {
        // Save to IndexedDB
        const transaction = db.transaction([STORE_NAME], 'readwrite');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.add(newTopic);
        
        request.onsuccess = () => {
            console.log('Topic saved successfully to IndexedDB');
            uploadedTopics.push(newTopic);
            
            alert(`Video "${newTopic.title}" uploaded successfully by ${newTopic.author}! It's now visible in the Our Videos section.`);
    
    // Reset form and close modal
            const form = document.querySelector('.upload-form');
            if (form) form.reset();
    closeUploadModal();
        };
        
        request.onerror = () => {
            console.error('Error saving topic to IndexedDB:', request.error);
            alert('Error saving video. Please try again.');
        };
        
    } catch (error) {
        console.error('Error accessing IndexedDB:', error);
        alert('Error saving video. Please try again.');
    }
}

// Handle contact form submission
document.querySelector('.contact-form').addEventListener('submit', function(e) {
    e.preventDefault();
    
    const formData = new FormData(this);
    const name = this.querySelector('input[type="text"]').value;
    const email = this.querySelector('input[type="email"]').value;
    const subject = this.querySelectorAll('input[type="text"]')[1].value;
    const message = this.querySelector('textarea').value;
    
    alert(`Thank you for your message, ${name}! We'll get back to you soon.`);
    
    // Reset form
    this.reset();
});

// Add animation on scroll
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
        }
    });
}, observerOptions);

// Observe elements for animation
document.addEventListener('DOMContentLoaded', () => {
    const animatedElements = document.querySelectorAll('.topic-card, .feature, .contact-item');
    
    animatedElements.forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(30px)';
        el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(el);
    });
});

// Add topic to website - REMOVED: This function was adding uploaded videos to topics section
// Uploaded videos should only appear in the Chemistry Videos section, not in Topics
function addTopicToWebsite(topic) {
    // Do nothing - uploaded videos should not appear in the topics section
    // They will only appear in the Chemistry Videos section via loadStudentVideos()
    console.log('Topic upload detected but not adding to topics section:', topic.title);
}

// Get category icon
function getCategoryIcon(category) {
    const icons = {
        'reactions': 'flask',
        'stoichiometry': 'percentage',
        'thermochemistry': 'temperature-high',
        'atomic': 'atom',
        'solutions': 'tint',
        'electrochemistry': 'bolt',
        'other': 'book'
    };
    return icons[category] || 'book';
}

// Show topic details modal
function showTopicDetails(title, content, category, topicId = null) {
    const modal = document.getElementById('topicDetailsModal');
    const titleElement = document.getElementById('topicDetailsTitle');
    const categoryElement = document.getElementById('topicDetailsCategory');
    const authorElement = document.getElementById('topicDetailsAuthor');
    const contentElement = document.getElementById('topicDetailsContent');
    const filesElement = document.getElementById('topicDetailsFiles');
    
    titleElement.textContent = title;
    categoryElement.textContent = category.charAt(0).toUpperCase() + category.slice(1);
    
    // Find topic details if it's an uploaded topic
    if (topicId) {
        const topic = uploadedTopics.find(t => t.id === topicId);
        if (topic) {
            authorElement.textContent = topic.author;
            contentElement.innerHTML = formatContent(topic.content);
            
            // Display files
            if (topic.files && topic.files.length > 0) {
                filesElement.innerHTML = '<h4>Attached Files:</h4>';
                console.log('Topic files:', topic.files); // Debug log
                topic.files.forEach(file => {
                    console.log('Processing file:', file.name, file.type); // Debug log
                    if (file.type && file.type.startsWith('video/')) {
                        filesElement.innerHTML += `
                            <div class="video-container">
                                <video controls style="width: 100%; max-width: 600px;">
                                    <source src="${file.data}" type="${file.type}">
                                    Your browser does not support the video tag.
                                </video>
                                <p><strong>${file.name}</strong> (${formatFileSize(file.size)})</p>
                            </div>
                        `;
                    } else {
                        filesElement.innerHTML += `
                            <div class="file-item">
                                <i class="fas fa-file"></i>
                                <a href="${file.data}" download="${file.name}">${file.name}</a>
                                <span>(${formatFileSize(file.size)})</span>
                            </div>
                        `;
                    }
                });
            } else {
                filesElement.innerHTML = '<p>No files attached to this topic.</p>';
            }
        }
    } else {
        // Default topic
        authorElement.textContent = 'Chemistry Club';
        contentElement.innerHTML = formatContent(content);
        filesElement.innerHTML = '';
    }
    
    modal.style.display = 'block';
    document.body.style.overflow = 'hidden';
}

// Close topic details modal
function closeTopicDetailsModal() {
    const modal = document.getElementById('topicDetailsModal');
    modal.style.display = 'none';
    document.body.style.overflow = 'auto';
}

// Format content with line breaks
function formatContent(content) {
    return content.replace(/\n/g, '<br>');
}

// Format file size
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Load uploaded topics from IndexedDB
async function loadUploadedTopics() {
    if (!db) {
        console.error('Database not initialized');
        return;
    }
    
    try {
        const transaction = db.transaction([STORE_NAME], 'readonly');
        const store = transaction.objectStore(STORE_NAME);
        const request = store.getAll();
        
        request.onsuccess = () => {
            uploadedTopics = request.result || [];
            console.log('Loaded', uploadedTopics.length, 'videos from IndexedDB');
        };
        
        request.onerror = () => {
            console.error('Error loading videos from IndexedDB:', request.error);
        };
    } catch (error) {
        console.error('Error accessing IndexedDB:', error);
    }
}





// Add particle effect to hero section
function createParticle() {
    const hero = document.querySelector('.hero');
    if (!hero) return;
    
    const particle = document.createElement('div');
    
    particle.style.position = 'absolute';
    particle.style.width = '4px';
    particle.style.height = '4px';
    particle.style.background = 'rgba(255, 255, 255, 0.6)';
    particle.style.borderRadius = '50%';
    particle.style.pointerEvents = 'none';
    
    const startX = Math.random() * window.innerWidth;
    const startY = window.innerHeight + 10;
    const endX = startX + (Math.random() - 0.5) * 200;
    const endY = -10;
    const duration = Math.random() * 3000 + 2000;
    
    particle.style.left = startX + 'px';
    particle.style.top = startY + 'px';
    
    hero.appendChild(particle);
    
    const animation = particle.animate([
        { transform: 'translate(0, 0)', opacity: 1 },
        { transform: `translate(${endX - startX}px, ${endY - startY}px)`, opacity: 0 }
    ], {
        duration: duration,
        easing: 'linear'
    });
    
    animation.onfinish = () => {
        particle.remove();
    };
}

// Create particles periodically
setInterval(createParticle, 500);

// Add typing effect to hero title
function typeWriter(element, text, speed = 100) {
    let i = 0;
    element.innerHTML = '';
    
    function type() {
        if (i < text.length) {
            element.innerHTML += text.charAt(i);
            i++;
            setTimeout(type, speed);
        }
    }
    
    type();
}

// Initialize typing effect when page loads
document.addEventListener('DOMContentLoaded', () => {
    const heroTitle = document.querySelector('.hero-title');
    if (heroTitle) {
        const originalText = heroTitle.textContent;
        setTimeout(() => {
            typeWriter(heroTitle, originalText, 80);
        }, 500);
    }
});

// Add hover effects to topic cards
document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.topic-card').forEach(card => {
        card.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-10px) scale(1.02)';
        });
        
        card.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0) scale(1)';
        });
    });
});

// Add loading animation
window.addEventListener('load', () => {
    document.body.style.opacity = '0';
    document.body.style.transition = 'opacity 0.5s ease';
    
    setTimeout(() => {
        document.body.style.opacity = '1';
    }, 100);
});

// Add scroll progress indicator
function createScrollProgress() {
    const progressBar = document.createElement('div');
    progressBar.style.position = 'fixed';
    progressBar.style.top = '0';
    progressBar.style.left = '0';
    progressBar.style.width = '0%';
    progressBar.style.height = '3px';
    progressBar.style.background = 'linear-gradient(90deg, #000000, #333333)';
    progressBar.style.zIndex = '9999';
    progressBar.style.transition = 'width 0.1s ease';
    
    document.body.appendChild(progressBar);
    
    window.addEventListener('scroll', () => {
        const scrollTop = window.pageYOffset;
        const docHeight = document.body.offsetHeight - window.innerHeight;
        const scrollPercent = (scrollTop / docHeight) * 100;
        progressBar.style.width = scrollPercent + '%';
    });
}

// Initialize scroll progress
createScrollProgress();

// Add tooltip functionality
function addTooltips() {
    const tooltipElements = document.querySelectorAll('[data-tooltip]');
    
    tooltipElements.forEach(element => {
        element.addEventListener('mouseenter', function() {
            const tooltip = document.createElement('div');
            tooltip.className = 'tooltip';
            tooltip.textContent = this.getAttribute('data-tooltip');
            tooltip.style.position = 'absolute';
            tooltip.style.background = '#000000';
            tooltip.style.color = 'white';
            tooltip.style.padding = '8px 12px';
            tooltip.style.borderRadius = '6px';
            tooltip.style.fontSize = '14px';
            tooltip.style.zIndex = '10000';
            tooltip.style.pointerEvents = 'none';
            tooltip.style.opacity = '0';
            tooltip.style.transition = 'opacity 0.3s ease';
            
            document.body.appendChild(tooltip);
            
            const rect = this.getBoundingClientRect();
            tooltip.style.left = rect.left + (rect.width / 2) - (tooltip.offsetWidth / 2) + 'px';
            tooltip.style.top = rect.top - tooltip.offsetHeight - 10 + 'px';
            
            setTimeout(() => {
                tooltip.style.opacity = '1';
            }, 10);
            
            this.tooltip = tooltip;
        });
        
        element.addEventListener('mouseleave', function() {
            if (this.tooltip) {
                this.tooltip.remove();
                this.tooltip = null;
            }
        });
    });
}

// Initialize tooltips
addTooltips(); 

// Profile Panel Functions
function openProfilePanel() {
    if (!currentUser) return;
    
    // Update profile panel content
    const profilePanelAvatar = document.getElementById('profilePanelAvatar');
    const profilePanelName = document.getElementById('profilePanelName');
    const profilePanelRole = document.getElementById('profilePanelRole');
    const profilePanelJoinDate = document.getElementById('profilePanelJoinDate');
    
    // Set avatar
    profilePanelAvatar.textContent = (currentUser.name || currentUser.username || 'U')[0].toUpperCase();
    
    // Set name and role
    profilePanelName.textContent = currentUser.name || currentUser.username;
    profilePanelRole.textContent = currentUser.isAdmin ? 'Admin' : 'Student';
    
    // Set join date - July 27th for admins, current date for students
    let joinDate;
    if (currentUser.isAdmin) {
        joinDate = 'July 27, 2024';
    } else {
        joinDate = new Date().toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        });
    }
    profilePanelJoinDate.querySelector('span').textContent = joinDate;
    
    // Update stats (placeholder data for now)
    document.getElementById('profileTopicsCount').textContent = '12';
    document.getElementById('profileQuestionsCount').textContent = '5';
    document.getElementById('profileAnswersCount').textContent = '8';
    
    // Show/hide admin-only buttons
    const adminButtons = document.querySelectorAll('.action-btn.admin-only');
    adminButtons.forEach(btn => {
        if (currentUser.isAdmin) {
            btn.classList.add('show');
        } else {
            btn.classList.remove('show');
        }
    });
    
    // Show the modal
    document.getElementById('profilePanelModal').style.display = 'block';
    document.body.style.overflow = 'hidden';
}

function closeProfilePanel() {
    document.getElementById('profilePanelModal').style.display = 'none';
    document.body.style.overflow = 'auto';
}

function openChangePasswordModal() {
    closeProfilePanel();
    document.getElementById('changePasswordModal').style.display = 'block';
    document.body.style.overflow = 'hidden';
}

function closeChangePasswordModal() {
    document.getElementById('changePasswordModal').style.display = 'none';
    document.body.style.overflow = 'auto';
    document.getElementById('changePasswordForm').reset();
}

function confirmDeleteAccount() {
    closeProfilePanel();
    document.getElementById('deleteAccountModal').style.display = 'block';
    document.body.style.overflow = 'hidden';
}

function closeDeleteAccountModal() {
    document.getElementById('deleteAccountModal').style.display = 'none';
    document.body.style.overflow = 'auto';
    document.getElementById('deleteAccountForm').reset();
}

function openAdminPanel() {
    closeProfilePanel();
    openUploadModal();
}

function viewAllUsers() {
    closeProfilePanel();
    alert('User management feature coming soon!');
}

function exportUserData() {
    const joinDate = currentUser.isAdmin ? 'July 27, 2024' : new Date().toLocaleDateString();
    const userData = {
        username: currentUser.username,
        isAdmin: currentUser.isAdmin,
        joinDate: joinDate,
        topicsViewed: 12,
        questionsAsked: 5,
        answersGiven: 8
    };
    
    const dataStr = JSON.stringify(userData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `${currentUser.username}_data.json`;
    link.click();
    
    URL.revokeObjectURL(url);
    alert('Your data has been exported!');
}

// Change Password Form Handler
document.getElementById('changePasswordForm').addEventListener('submit', function(e) {
    e.preventDefault();
    
    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmNewPassword = document.getElementById('confirmNewPassword').value;
    
    // Validate current password
    if (currentPassword !== currentUser.password) {
        alert('Current password is incorrect!');
        return;
    }
    
    // Validate new password
    if (newPassword.length < 6) {
        alert('New password must be at least 6 characters long!');
        return;
    }
    
    if (newPassword !== confirmNewPassword) {
        alert('New passwords do not match!');
        return;
    }
    
    // Update password
    currentUser.password = newPassword;
    
    // Update in users array
    const userIndex = users.findIndex(u => u.username === currentUser.username);
    if (userIndex !== -1) {
        users[userIndex].password = newPassword;
        localStorage.setItem('users', JSON.stringify(users));
    }
    
    // Update current user in localStorage
    localStorage.setItem('currentUser', JSON.stringify(currentUser));
    
    closeChangePasswordModal();
    alert('Password changed successfully!');
});

// Delete Account Form Handler
document.getElementById('deleteAccountForm').addEventListener('submit', function(e) {
    e.preventDefault();
    
    const confirmPassword = document.getElementById('deleteConfirmPassword').value;
    const confirmCheckbox = document.getElementById('deleteConfirmCheckbox').checked;
    
    if (confirmPassword !== currentUser.password) {
        alert('Password is incorrect!');
        return;
    }
    
    if (!confirmCheckbox) {
        alert('Please confirm that you understand this action is irreversible!');
        return;
    }
    
    // Remove user from users array
    const userIndex = users.findIndex(u => u.username === currentUser.username);
    if (userIndex !== -1) {
        users.splice(userIndex, 1);
        localStorage.setItem('users', JSON.stringify(users));
    }
    
    // Clear current user data
    localStorage.removeItem('currentUser');
    
    closeDeleteAccountModal();
    alert('Account deleted successfully!');
    
    // Redirect to login
    logout();
});

// Close modals when clicking outside
window.addEventListener('click', function(e) {
    const profileModal = document.getElementById('profilePanelModal');
    const changePasswordModal = document.getElementById('changePasswordModal');
    const deleteAccountModal = document.getElementById('deleteAccountModal');
    
    if (e.target === profileModal) {
        closeProfilePanel();
    }
    if (e.target === changePasswordModal) {
        closeChangePasswordModal();
    }
    if (e.target === deleteAccountModal) {
        closeDeleteAccountModal();
    }
});