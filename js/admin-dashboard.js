
import { supabase } from './supabase.js';



const logoutButton = document.getElementById('logoutButton');

if (logoutButton) {
    logoutButton.addEventListener('click', async () => {
        await supabase.auth.signOut();
        window.location.href = 'admin-login.html';
    });
}



async function verifyAdmin() {

    const {
        data: { session },
        error: sessionError
    } = await supabase.auth.getSession();

    if (sessionError || !session) {
        window.location.href = 'admin-login.html';
        return false;
    }

    const { data: profile, error } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .single();

    if (error || !profile || profile.role !== 'admin') {
        await supabase.auth.signOut();
        window.location.href = 'admin-login.html';
        return false;
    }

    return true;
}



function escapeHTML(value) {

    return String(value ?? '').replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[character]);

}

function formatDate(dateValue) {

    if (!dateValue) return 'Not available';

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return 'Not available';
    }

    return date.toLocaleString('en-PH', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });

}



async function loadStatistics() {

    const totalEventsElement =
        document.getElementById('totalEvents');

    const upcomingEventsElement =
        document.getElementById('upcomingEvents');

    const totalRegistrationsElement =
        document.getElementById('totalRegistrations');

    if (
        !totalEventsElement ||
        !upcomingEventsElement ||
        !totalRegistrationsElement
    ) {
        console.error('Statistics elements not found.');
        return;
    }

    const { count: totalEvents, error: eventsError } =
        await supabase
            .from('events')
            .select('event_id', {
                count: 'exact',
                head: true
            });

    const { count: upcomingEvents, error: upcomingError } =
        await supabase
            .from('events')
            .select('event_id', {
                count: 'exact',
                head: true
            })
            .eq('status', 'upcoming');

    const { count: totalRegistrations, error: registrationsError } =
        await supabase
            .from('event_registrations')
            .select('registration_id', {
                count: 'exact',
                head: true
            });

    if (eventsError || upcomingError || registrationsError) {

        console.error('STATISTICS ERROR:', {
            eventsError,
            upcomingError,
            registrationsError
        });

        return;
    }

    totalEventsElement.textContent = totalEvents ?? 0;
    upcomingEventsElement.textContent = upcomingEvents ?? 0;
    totalRegistrationsElement.textContent = totalRegistrations ?? 0;

}



const eventForm = document.getElementById('eventForm');

if (eventForm) {

    eventForm.addEventListener('submit', async (e) => {

        e.preventDefault();

        const eventName =
            document.getElementById('eventName').value.trim();

        const eventCategory =
            document.getElementById('eventCategory').value;

        const department =
            document.getElementById('department').value;

        const description =
            document.getElementById('eventDescription').value.trim();

        const message =
            document.getElementById('eventMessage');

        const saveButton =
            document.getElementById('saveEventButton');

        if (!eventName) {
            message.textContent = 'Please enter an event name.';
            message.style.color = '#c0392b';
            return;
        }

        if (eventCategory === 'Department' && !department) {
            message.textContent =
                'Please select the eligible department.';

            message.style.color = '#c0392b';
            return;
        }

        saveButton.disabled = true;
        saveButton.textContent = 'Creating Event...';

        try {

            const { error } = await supabase
                .from('events')
                .insert([{
                    event_name: eventName,
                    description: description || null,
                    schedule: 'TBA',
                    venue: 'Quadrangle',
                    event_category: eventCategory,

                    eligible_department_id:
                        eventCategory === 'Department'
                            ? department
                            : null,

                    status: 'upcoming'
                }]);

            if (error) throw error;

            message.textContent = 'Event created successfully!';
            message.style.color = '#16834a';

            eventForm.reset();

            document.getElementById('eventDate').value = 'TBA';
            document.getElementById('eventVenue').value = 'Quadrangle';

            await loadEvents();
            await loadStatistics();

        } catch (error) {

            console.error('CREATE EVENT ERROR:', error);

            message.textContent =
                'Unable to create event: ' + error.message;

            message.style.color = '#c0392b';

        } finally {

            saveButton.disabled = false;
            saveButton.textContent = 'Create Event';

        }

    });

}



async function loadEvents() {

    const container =
        document.getElementById('adminEventsContainer');

    if (!container) return;

    container.innerHTML = 'Loading events...';

    const { data: events, error } = await supabase
        .from('events')
        .select(`
            event_id,
            event_name,
            description,
            schedule,
            venue,
            event_category,
            eligible_department_id,
            status
        `)
        .order('event_id', { ascending: false });

    if (error) {

        console.error('LOAD EVENTS ERROR:', error);

        container.textContent =
            'Unable to load events: ' + error.message;

        return;
    }

    if (!events || events.length === 0) {

        container.innerHTML =
            '<p>No events have been created yet.</p>';

        return;
    }

    container.innerHTML = events.map(event => {

        const department =
            event.eligible_department_id || 'All Departments';

        return `
            <div class="admin-event-card">

                <div>
                    <h3>${escapeHTML(event.event_name)}</h3>

                    <p>Category: ${escapeHTML(event.event_category)}</p>

                    <p>Department: ${escapeHTML(department)}</p>

                    <p>Schedule: ${escapeHTML(event.schedule || 'TBA')}</p>

                    <p>Venue: ${escapeHTML(event.venue || 'Quadrangle')}</p>

                    <p>Status: ${escapeHTML(event.status)}</p>
                </div>

                <button
                    class="delete-event-button"
                    data-event-id="${event.event_id}">
                    Delete
                </button>

            </div>
        `;

    }).join('');

}



const eventsContainer =
    document.getElementById('adminEventsContainer');

if (eventsContainer) {

    eventsContainer.addEventListener('click', async (e) => {

        const button =
            e.target.closest('.delete-event-button');

        if (!button) return;

        const eventId =
            Number(button.dataset.eventId);

        if (!Number.isSafeInteger(eventId)) return;

        const confirmed = confirm(
            'Are you sure you want to delete this event?'
        );

        if (!confirmed) return;

        button.disabled = true;
        button.textContent = 'Deleting...';

        try {

            const { error } = await supabase
                .from('events')
                .delete()
                .eq('event_id', eventId);

            if (error) throw error;

            await loadEvents();
            await loadStatistics();
            await loadRegisteredStudents();

        } catch (error) {

            console.error('DELETE EVENT ERROR:', error);

            alert('Unable to delete event: ' + error.message);

            button.disabled = false;
            button.textContent = 'Delete';

        }

    });

}



let allRegistrations = [];

const studentSearch =
    document.getElementById('studentSearch');

const departmentFilter =
    document.getElementById('departmentFilter');

function renderRegisteredStudents() {

    const container =
        document.getElementById('registeredStudentsContainer');

    if (!container) return;

    const searchValue =
        (studentSearch?.value || '').trim().toLowerCase();

    const selectedDepartment =
        departmentFilter?.value || '';

    const filteredRegistrations = allRegistrations.filter(registration => {

        const student = registration.student;
        const event = registration.event;

        const searchableText = [
            student?.full_name,
            student?.student_id,
            student?.email,
            student?.department_id,
            event?.event_name,
            event?.event_category
        ].join(' ').toLowerCase();

        const matchesSearch =
            searchableText.includes(searchValue);

        const matchesDepartment =
            !selectedDepartment ||
            student?.department_id === selectedDepartment;

        return matchesSearch && matchesDepartment;

    });

    if (allRegistrations.length === 0) {

        container.innerHTML = `
            <div class="empty-state">
                <h3>No Registered Students Yet</h3>
                <p>
                    Students who register for events
                    will appear here.
                </p>
            </div>
        `;

        return;
    }

    if (filteredRegistrations.length === 0) {

        container.innerHTML = `
            <div class="empty-state">
                <h3>No Matching Students</h3>
                <p>Try another search term or department.</p>
            </div>

            <p class="registration-count">
                Showing 0 of ${allRegistrations.length} registrations
            </p>
        `;

        return;
    }

    container.innerHTML = `

        <div class="registrations-table-wrapper">

            <table class="registrations-table">

                <thead>
                    <tr>
                        <th>Student Name</th>
                        <th>Student ID</th>
                        <th>Email</th>
                        <th>Department</th>
                        <th>Event</th>
                        <th>Category</th>
                        <th>Registration Date</th>
                        <th>Action</th>
                    </tr>
                </thead>

                <tbody>

                    ${filteredRegistrations.map(registration => {

                        const student = registration.student;
                        const event = registration.event;

                        return `
                            <tr>

                                <td>
                                    <strong>
                                        ${escapeHTML(
                                            student?.full_name || 'Unknown Student'
                                        )}
                                    </strong>
                                </td>

                                <td>
                                    ${escapeHTML(
                                        student?.student_id || 'Not provided'
                                    )}
                                </td>

                                <td>
                                    ${escapeHTML(
                                        student?.email || 'Not available'
                                    )}
                                </td>

                                <td>
                                    ${escapeHTML(
                                        student?.department_id || 'Not assigned'
                                    )}
                                </td>

                                <td>
                                    ${escapeHTML(
                                        event?.event_name || 'Event unavailable'
                                    )}
                                </td>

                                <td>
                                    ${escapeHTML(
                                        event?.event_category || 'Not available'
                                    )}
                                </td>

                                <td>
                                    ${escapeHTML(
                                        formatDate(registration.registration_date)
                                    )}
                                </td>

                                <td>
                                    <button
                                        type="button"
                                        class="view-student-button"
                                        data-registration-id="${escapeHTML(registration.registration_id)}">
                                        View Details
                                    </button>
                                </td>

                            </tr>
                        `;

                    }).join('')}

                </tbody>

            </table>

        </div>

        <p class="registration-count">
            Showing ${filteredRegistrations.length}
            of ${allRegistrations.length} registrations
        </p>

    `;

}



async function loadRegisteredStudents() {

    const container =
        document.getElementById('registeredStudentsContainer');

    if (!container) return;

    container.innerHTML = 'Loading registered students...';

    try {

      

        const { data: registrations, error: registrationError } =
            await supabase
                .from('event_registrations')
                .select(`
                    registration_id,
                    user_id,
                    event_id,
                    registration_date
                `)
                .order('registration_date', {
                    ascending: false
                });

        if (registrationError) throw registrationError;

        if (!registrations || registrations.length === 0) {

            allRegistrations = [];
            renderRegisteredStudents();
            return;

        }

       

        const userIds = [
            ...new Set(registrations.map(r => r.user_id))
        ];

        const eventIds = [
            ...new Set(registrations.map(r => r.event_id))
        ];

       

        const { data: students, error: studentError } =
            await supabase
                .from('profiles')
                .select(`
                    id,
                    full_name,
                    student_id,
                    email,
                    department_id
                `)
                .in('id', userIds);

        if (studentError) throw studentError;

       

        const { data: events, error: eventError } =
            await supabase
                .from('events')
                .select(`
                    event_id,
                    event_name,
                    event_category
                `)
                .in('event_id', eventIds);

        if (eventError) throw eventError;

       

        const studentMap = new Map(
            (students || []).map(student => [
                student.id,
                student
            ])
        );

        const eventMap = new Map(
            (events || []).map(event => [
                String(event.event_id),
                event
            ])
        );

        

        allRegistrations = registrations.map(registration => {

            return {
                ...registration,

                student: studentMap.get(registration.user_id) || null,

                event: eventMap.get(
                    String(registration.event_id)
                ) || null
            };

        });

        renderRegisteredStudents();

    } catch (error) {

        console.error('LOAD REGISTERED STUDENTS ERROR:', error);

        container.innerHTML = `
            <p class="registration-error">
                Unable to load registered students:
                ${escapeHTML(error.message)}
            </p>
        `;

    }

}



if (studentSearch) {

    studentSearch.addEventListener('input', () => {
        renderRegisteredStudents();
    });

}

if (departmentFilter) {

    departmentFilter.addEventListener('change', () => {
        renderRegisteredStudents();
    });

}



const refreshRegistrationsButton =
    document.getElementById('refreshRegistrationsButton');

if (refreshRegistrationsButton) {

    refreshRegistrationsButton.addEventListener('click', async () => {

        refreshRegistrationsButton.disabled = true;
        refreshRegistrationsButton.textContent = 'Refreshing...';

        try {

            await loadRegisteredStudents();

        } finally {

            refreshRegistrationsButton.disabled = false;
            refreshRegistrationsButton.textContent = 'Refresh';

        }

    });

}



const studentDetailsModal =
    document.getElementById('studentDetailsModal');

const studentDetailsContent =
    document.getElementById('studentDetailsContent');

const closeStudentModal =
    document.getElementById('closeStudentModal');

const registeredStudentsContainer =
    document.getElementById('registeredStudentsContainer');

function openStudentDetails(registrationId) {

    const registration = allRegistrations.find(
        item => String(item.registration_id) === String(registrationId)
    );

    if (!registration || !studentDetailsModal || !studentDetailsContent) {
        return;
    }

    const student = registration.student;

    if (!student) {
        studentDetailsContent.innerHTML =
            '<p>Student information is unavailable.</p>';

        studentDetailsModal.classList.add('show');
        return;
    }

   

    const studentRegistrations = allRegistrations.filter(
        item => item.user_id === registration.user_id
    );

    studentDetailsContent.innerHTML = `

        <div class="student-info-grid">

            <div class="student-info-item">
                <small>Full Name</small>
                <strong>
                    ${escapeHTML(student.full_name || 'Not available')}
                </strong>
            </div>

            <div class="student-info-item">
                <small>Student ID</small>
                <strong>
                    ${escapeHTML(student.student_id || 'Not provided')}
                </strong>
            </div>

            <div class="student-info-item">
                <small>Email Address</small>
                <strong>
                    ${escapeHTML(student.email || 'Not available')}
                </strong>
            </div>

            <div class="student-info-item">
                <small>Department</small>
                <strong>
                    ${escapeHTML(student.department_id || 'Not assigned')}
                </strong>
            </div>

        </div>

        <h3 class="student-events-title">
            Event Registration History
        </h3>

        ${
            studentRegistrations.length > 0
                ? studentRegistrations.map(item => `

                    <div class="student-event-item">

                        <h4>
                            ${escapeHTML(
                                item.event?.event_name || 'Event unavailable'
                            )}
                        </h4>

                        <p>
                            Category:
                            ${escapeHTML(
                                item.event?.event_category || 'Not available'
                            )}
                        </p>

                        <p>
                            Registered:
                            ${escapeHTML(
                                formatDate(item.registration_date)
                            )}
                        </p>

                    </div>

                `).join('')
                : '<p>No event registrations found.</p>'
        }

        <p class="registration-count">
            Total event registrations: ${studentRegistrations.length}
        </p>

    `;

    studentDetailsModal.classList.add('show');

}



if (registeredStudentsContainer) {

    registeredStudentsContainer.addEventListener('click', (e) => {

        const button = e.target.closest('.view-student-button');

        if (!button) return;

        openStudentDetails(button.dataset.registrationId);

    });

}



if (closeStudentModal) {

    closeStudentModal.addEventListener('click', () => {

        studentDetailsModal.classList.remove('show');

    });

}



if (studentDetailsModal) {

    studentDetailsModal.addEventListener('click', (e) => {

        if (e.target === studentDetailsModal) {
            studentDetailsModal.classList.remove('show');
        }

    });

}



document.addEventListener('keydown', (e) => {

    if (
        e.key === 'Escape' &&
        studentDetailsModal?.classList.contains('show')
    ) {
        studentDetailsModal.classList.remove('show');
    }

});



async function initializeDashboard() {

    const isAdmin = await verifyAdmin();

    if (!isAdmin) return;

    await loadStatistics();
    await loadEvents();
    await loadRegisteredStudents();

}

initializeDashboard();
