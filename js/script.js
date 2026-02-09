/* ================================
   ATTENDANCE SYSTEM - JAVASCRIPT
   ================================ */

// ================================
// 1. DATA MANAGEMENT
// ================================

/**
 * Initialize localStorage with default data if not present
 * Structures:
 * - students: Array of {id, rollNo, name, email}
 * - attendance: Object with date keys, containing attendance records
 * - user: Current logged-in user info
 */
function initializeLocalStorage() {
    if (!localStorage.getItem('students')) {
        localStorage.setItem('students', JSON.stringify([]));
    }
    if (!localStorage.getItem('attendance')) {
        localStorage.setItem('attendance', JSON.stringify({}));
    }
}

/**
 * Get all students from localStorage
 * @returns {Array} Array of student objects
 */
function getStudents() {
    return JSON.parse(localStorage.getItem('students')) || [];
}

/**
 * Get all attendance records from localStorage
 * @returns {Object} Object with date keys and attendance arrays
 */
function getAttendance() {
    return JSON.parse(localStorage.getItem('attendance')) || {};
}

/**
 * Save students to localStorage
 * @param {Array} students - Array of student objects
 */
function saveStudents(students) {
    localStorage.setItem('students', JSON.stringify(students));
}

/**
 * Save attendance records to localStorage
 * @param {Object} attendance - Attendance records object
 */
function saveAttendanceData(attendance) {
    localStorage.setItem('attendance', JSON.stringify(attendance));
}

/**
 * Get current logged-in user from localStorage
 * @returns {Object|null} User object or null if not logged in
 */
function getCurrentUser() {
    const user = localStorage.getItem('currentUser');
    return user ? JSON.parse(user) : null;
}

/**
 * Set current logged-in user
 * @param {Object} user - User object
 */
function setCurrentUser(user) {
    localStorage.setItem('currentUser', JSON.stringify(user));
}

// ================================
// 2. AUTHENTICATION
// ================================

/**
 * Handle login form submission
 * @param {Event} event - Form submit event
 */
function handleLogin(event) {
    event.preventDefault();

    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const remember = document.getElementById('remember').checked;

    // Frontend-only validation (no actual authentication)
    if (username.trim() && password.trim()) {
        // Store user info
        const user = {
            username: username,
            loginTime: new Date().toLocaleString(),
            remembered: remember
        };

        setCurrentUser(user);
        
        // Initialize localStorage
        initializeLocalStorage();

        // Show success message and redirect
        showToast('Login successful! Welcome ' + username, 'success');
        
        // Clear form
        event.target.reset();

        // Redirect to dashboard after 500ms
        setTimeout(() => {
            showPage('dashboard');
        }, 500);
    } else {
        showToast('Please enter both username and password', 'error');
    }
}

/**
 * Handle logout
 */
function logout() {
    const confirmed = confirm('Are you sure you want to logout?');
    if (confirmed) {
        localStorage.removeItem('currentUser');
        showToast('Logged out successfully', 'success');
        
        setTimeout(() => {
            showPage('login');
        }, 500);
    }
}

/**
 * Check if user is logged in and redirect if not
 */
function checkAuthentication() {
    const user = getCurrentUser();
    if (!user) {
        showPage('login');
        showToast('Please login to continue', 'warning');
    }
}

// ================================
// 3. PAGE NAVIGATION
// ================================

/**
 * Show a specific page and hide others
 * @param {string} pageId - ID of the page to show
 */
function showPage(pageId) {
    // Check authentication for non-login pages
    if (pageId !== 'login' && !getCurrentUser()) {
        showPage('login');
        return;
    }

    // Hide all pages
    const pages = document.querySelectorAll('.page');
    pages.forEach(page => {
        page.classList.remove('active');
    });

    // Show the selected page
    const selectedPage = document.getElementById(pageId);
    if (selectedPage) {
        selectedPage.classList.add('active');

        // Load data based on page
        if (pageId === 'dashboard') {
            updateDashboard();
        } else if (pageId === 'manage') {
            displayStudentList();
        } else if (pageId === 'attendance') {
            updateAttendanceDisplay();
        } else if (pageId === 'history') {
            displayAttendanceHistory();
        }
    }

    // Scroll to top
    window.scrollTo(0, 0);
}

// ================================
// 4. STUDENT MANAGEMENT
// ================================

/**
 * Add a new student
 * @param {Event} event - Form submit event
 */
function addStudent(event) {
    event.preventDefault();

    const rollNo = document.getElementById('rollNo').value.trim();
    const name = document.getElementById('studentName').value.trim();
    const email = document.getElementById('studentEmail').value.trim();

    // Validation
    if (!rollNo || !name || !email) {
        showToast('Please fill in all fields', 'error');
        return;
    }

    // Check for duplicate roll number
    const students = getStudents();
    if (students.some(s => s.rollNo === rollNo)) {
        showToast('Roll number already exists', 'error');
        return;
    }

    // Create new student object
    const newStudent = {
        id: Date.now().toString(),
        rollNo: rollNo,
        name: name,
        email: email,
        dateAdded: new Date().toLocaleDateString()
    };

    // Add to students array
    students.push(newStudent);
    saveStudents(students);

    // Reset form and refresh display
    event.target.reset();
    displayStudentList();

    showToast(`Student ${name} added successfully!`, 'success');
}

/**
 * Delete a student by ID
 * @param {string} studentId - Student ID to delete
 */
function deleteStudent(studentId) {
    const confirmed = confirm('Are you sure you want to delete this student?');
    if (!confirmed) return;

    const students = getStudents();
    const studentIndex = students.findIndex(s => s.id === studentId);

    if (studentIndex > -1) {
        const deletedStudent = students[studentIndex];
        students.splice(studentIndex, 1);
        saveStudents(students);

        displayStudentList();
        showToast(`${deletedStudent.name} deleted successfully`, 'success');
    }
}

/**
 * Display all students in the student list table
 */
function displayStudentList() {
    const students = getStudents();
    const tbody = document.getElementById('studentList');

    if (students.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center">No students added yet</td></tr>';
        return;
    }

    tbody.innerHTML = students.map(student => `
        <tr>
            <td>${escapeHtml(student.rollNo)}</td>
            <td>${escapeHtml(student.name)}</td>
            <td>${escapeHtml(student.email)}</td>
            <td>
                <button class="btn btn-danger" onclick="deleteStudent('${student.id}')" style="padding: 0.35rem 0.75rem; font-size: 0.875rem;">
                    Delete
                </button>
            </td>
        </tr>
    `).join('');
}

/**
 * Populate filter dropdown with student names
 */
function populateStudentFilter() {
    const students = getStudents();
    const filterSelect = document.getElementById('filterStudent');

    // Keep the default option
    const defaultOption = filterSelect.querySelector('option[value=""]');
    filterSelect.innerHTML = '';
    filterSelect.appendChild(defaultOption);

    // Add student options
    students.forEach(student => {
        const option = document.createElement('option');
        option.value = student.id;
        option.textContent = `${student.rollNo} - ${student.name}`;
        filterSelect.appendChild(option);
    });
}

// ================================
// 5. ATTENDANCE MANAGEMENT
// ================================

/**
 * Update the attendance display table
 */
function updateAttendanceDisplay() {
    const students = getStudents();
    const tbody = document.getElementById('attendanceList');
    const dateInput = document.getElementById('attendanceDate');

    // Set today's date as default
    if (!dateInput.value) {
        dateInput.value = new Date().toISOString().split('T')[0];
    }

    if (students.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center">No students added yet. Add students from Manage Students page.</td></tr>';
        return;
    }

    const currentDate = dateInput.value;
    const attendance = getAttendance();
    const dateAttendance = attendance[currentDate] || {};

    tbody.innerHTML = students.map(student => {
        const status = dateAttendance[student.id] || null;
        const isPresent = status === 'present';
        const isAbsent = status === 'absent';

        return `
            <tr>
                <td>${escapeHtml(student.rollNo)}</td>
                <td>${escapeHtml(student.name)}</td>
                <td>
                    <div class="checkbox-group">
                        <label>
                            <input 
                                type="checkbox" 
                                class="attendance-checkbox-present" 
                                data-student-id="${student.id}"
                                ${isPresent ? 'checked' : ''}
                                onchange="handleAttendanceChange('${student.id}', 'present')"
                            >
                            Present
                        </label>
                        <label>
                            <input 
                                type="checkbox" 
                                class="attendance-checkbox-absent" 
                                data-student-id="${student.id}"
                                ${isAbsent ? 'checked' : ''}
                                onchange="handleAttendanceChange('${student.id}', 'absent')"
                            >
                            Absent
                        </label>
                    </div>
                </td>
                <td>
                    ${status ? `<span class="status-badge status-${status}">${status}</span>` : '<span class="status-badge status-unmarked">Not Marked</span>'}
                </td>
            </tr>
        `;
    }).join('');
}

/**
 * Handle attendance checkbox change
 * @param {string} studentId - Student ID
 * @param {string} status - 'present' or 'absent'
 */
function handleAttendanceChange(studentId, status) {
    const presentCheckbox = document.querySelector(`.attendance-checkbox-present[data-student-id="${studentId}"]`);
    const absentCheckbox = document.querySelector(`.attendance-checkbox-absent[data-student-id="${studentId}"]`);

    // Ensure only one checkbox is selected
    if (status === 'present' && presentCheckbox.checked) {
        absentCheckbox.checked = false;
    } else if (status === 'absent' && absentCheckbox.checked) {
        presentCheckbox.checked = false;
    }
}

/**
 * Mark all students as present
 */
function markAllPresent() {
    document.querySelectorAll('.attendance-checkbox-present').forEach(checkbox => {
        checkbox.checked = true;
        handleAttendanceChange(checkbox.dataset.studentId, 'present');
    });

    showToast('All students marked as present', 'success');
}

/**
 * Mark all students as absent
 */
function markAllAbsent() {
    document.querySelectorAll('.attendance-checkbox-absent').forEach(checkbox => {
        checkbox.checked = true;
        handleAttendanceChange(checkbox.dataset.studentId, 'absent');
    });

    showToast('All students marked as absent', 'success');
}

/**
 * Save attendance for the selected date
 */
function saveAttendance() {
    const students = getStudents();
    const dateInput = document.getElementById('attendanceDate');
    const currentDate = dateInput.value;

    if (!currentDate) {
        showToast('Please select a date', 'error');
        return;
    }

    const attendance = getAttendance();
    const dateAttendance = {};

    // Collect attendance data
    students.forEach(student => {
        const presentCheckbox = document.querySelector(`.attendance-checkbox-present[data-student-id="${student.id}"]`);
        const absentCheckbox = document.querySelector(`.attendance-checkbox-absent[data-student-id="${student.id}"]`);

        if (presentCheckbox.checked) {
            dateAttendance[student.id] = 'present';
        } else if (absentCheckbox.checked) {
            dateAttendance[student.id] = 'absent';
        }
    });

    // Check if any attendance was marked
    if (Object.keys(dateAttendance).length === 0) {
        showToast('Please mark attendance for at least one student', 'warning');
        return;
    }

    // Save to attendance object
    attendance[currentDate] = dateAttendance;
    saveAttendanceData(attendance);

    showToast('Attendance saved successfully for ' + currentDate, 'success');

    // Refresh display
    updateAttendanceDisplay();
}

// ================================
// 6. DASHBOARD
// ================================

/**
 * Update dashboard with statistics and recent attendance
 */
function updateDashboard() {
    const students = getStudents();
    const attendance = getAttendance();

    // Get today's date
    const today = new Date().toISOString().split('T')[0];
    const todayAttendance = attendance[today] || {};

    // Calculate statistics
    const totalStudents = students.length;
    const presentToday = Object.values(todayAttendance).filter(status => status === 'present').length;
    const absentToday = Object.values(todayAttendance).filter(status => status === 'absent').length;
    const attendancePercent = totalStudents > 0 ? Math.round((presentToday / totalStudents) * 100) : 0;

    // Update stat cards
    document.getElementById('totalStudents').textContent = totalStudents;
    document.getElementById('presentToday').textContent = presentToday;
    document.getElementById('absentToday').textContent = absentToday;
    document.getElementById('attendancePercent').textContent = attendancePercent + '%';

    // Display recent attendance
    displayRecentAttendance();
}

/**
 * Display recent attendance records in dashboard
 */
function displayRecentAttendance() {
    const students = getStudents();
    const attendance = getAttendance();
    const tbody = document.getElementById('recentAttendance');

    // Get all dates and sort in descending order
    const dates = Object.keys(attendance).sort().reverse().slice(0, 10);

    if (dates.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center">No attendance records found</td></tr>';
        return;
    }

    const rows = [];

    // Build rows for all attendance records (limit to 20)
    dates.forEach(date => {
        const dateAttendance = attendance[date];
        
        Object.entries(dateAttendance).forEach(([studentId, status]) => {
            const student = students.find(s => s.id === studentId);
            
            if (student && rows.length < 20) {
                rows.push({
                    rollNo: student.rollNo,
                    name: student.name,
                    status: status,
                    date: new Date(date).toLocaleDateString()
                });
            }
        });
    });

    if (rows.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center">No attendance records found</td></tr>';
        return;
    }

    tbody.innerHTML = rows.map(row => `
        <tr>
            <td>${escapeHtml(row.rollNo)}</td>
            <td>${escapeHtml(row.name)}</td>
            <td><span class="status-badge status-${row.status}">${row.status}</span></td>
            <td>${row.date}</td>
        </tr>
    `).join('');
}

// ================================
// 7. ATTENDANCE HISTORY
// ================================

/**
 * Display attendance history with filters
 */
function displayAttendanceHistory() {
    populateStudentFilter();
    filterHistory();
}

/**
 * Filter attendance history based on selected filters
 */
function filterHistory() {
    const students = getStudents();
    const attendance = getAttendance();

    const filterStudent = document.getElementById('filterStudent').value;
    const filterMonth = document.getElementById('filterMonth').value;

    const tbody = document.getElementById('historyList');
    const rows = [];

    // Iterate through all attendance records
    Object.entries(attendance).forEach(([date, dateAttendance]) => {
        // Check if date matches month filter
        if (filterMonth && !date.startsWith(filterMonth)) {
            return;
        }

        Object.entries(dateAttendance).forEach(([studentId, status]) => {
            // Check if student matches student filter
            if (filterStudent && studentId !== filterStudent) {
                return;
            }

            const student = students.find(s => s.id === studentId);
            if (student) {
                rows.push({
                    rollNo: student.rollNo,
                    name: student.name,
                    date: new Date(date).toLocaleDateString(),
                    status: status
                });
            }
        });
    });

    // Sort by date descending
    rows.sort((a, b) => new Date(b.date) - new Date(a.date));

    if (rows.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center">No attendance records found</td></tr>';
        return;
    }

    tbody.innerHTML = rows.map(row => `
        <tr>
            <td>${escapeHtml(row.rollNo)}</td>
            <td>${escapeHtml(row.name)}</td>
            <td>${row.date}</td>
            <td><span class="status-badge status-${row.status}">${row.status}</span></td>
        </tr>
    `).join('');
}

/**
 * Export attendance history as CSV
 */
function exportHistory() {
    const students = getStudents();
    const attendance = getAttendance();

    if (Object.keys(attendance).length === 0) {
        showToast('No attendance records to export', 'warning');
        return;
    }

    // Prepare CSV data
    let csv = 'Roll No,Name,Date,Status\n';

    const rows = [];

    Object.entries(attendance).forEach(([date, dateAttendance]) => {
        Object.entries(dateAttendance).forEach(([studentId, status]) => {
            const student = students.find(s => s.id === studentId);
            if (student) {
                csv += `${escapeCSV(student.rollNo)},${escapeCSV(student.name)},${date},${status}\n`;
            }
        });
    });

    // Create blob and download
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);

    link.setAttribute('href', url);
    link.setAttribute('download', `attendance_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast('Attendance exported successfully', 'success');
}

// ================================
// 8. UTILITY FUNCTIONS
// ================================

/**
 * Display toast notification
 * @param {string} message - Message to display
 * @param {string} type - 'success', 'error', 'warning'
 */
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type} show`;

    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

/**
 * Escape HTML special characters to prevent XSS
 * @param {string} text - Text to escape
 * @returns {string} Escaped text
 */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * Escape CSV special characters
 * @param {string} text - Text to escape
 * @returns {string} Escaped text
 */
function escapeCSV(text) {
    if (text.includes(',') || text.includes('"') || text.includes('\n')) {
        return '"' + text.replace(/"/g, '""') + '"';
    }
    return text;
}

// ================================
// 9. INITIALIZATION
// ================================

/**
 * Initialize the application on page load
 */
function initializeApp() {
    // Initialize localStorage
    initializeLocalStorage();

    // Check if user is logged in
    const user = getCurrentUser();
    if (!user) {
        showPage('login');
    } else {
        showPage('dashboard');
        showToast(`Welcome back, ${user.username}!`, 'success');
    }

    // Set today's date in attendance date input
    const dateInput = document.getElementById('attendanceDate');
    if (dateInput) {
        dateInput.value = new Date().toISOString().split('T')[0];
    }
}

/**
 * Add sample data for demonstration
 */
function addSampleData() {
    const students = getStudents();
    
    // Only add sample data if there are no students
    if (students.length > 0) {
        return;
    }

    const sampleStudents = [
        { id: '1', rollNo: '001', name: 'Raj Kumar', email: 'raj.kumar@college.edu', dateAdded: new Date().toLocaleDateString() },
        { id: '2', rollNo: '002', name: 'Priya Sharma', email: 'priya.sharma@college.edu', dateAdded: new Date().toLocaleDateString() },
        { id: '3', rollNo: '003', name: 'Amit Patel', email: 'amit.patel@college.edu', dateAdded: new Date().toLocaleDateString() },
        { id: '4', rollNo: '004', name: 'Sneha Singh', email: 'sneha.singh@college.edu', dateAdded: new Date().toLocaleDateString() },
        { id: '5', rollNo: '005', name: 'Vikram Desai', email: 'vikram.desai@college.edu', dateAdded: new Date().toLocaleDateString() }
    ];

    saveStudents(sampleStudents);
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
    addSampleData();
});

// Prevent going back to login after logout (optional)
window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
        checkAuthentication();
    }
});
