
import { supabase } from './supabase.js';



const studentName = document.getElementById('studentName');
const topbarName = document.getElementById('topbarName');
const profileInitials = document.getElementById('profileInitials');

const infoName = document.getElementById('infoName');
const infoStudentId = document.getElementById('infoStudentId');
const infoEmail = document.getElementById('infoEmail');
const infoDepartment = document.getElementById('infoDepartment');

const profileMessage = document.getElementById('profileMessage');
const logoutButton = document.getElementById('logoutButton');

const eventsContainer = document.getElementById('eventsContainer');
const registrationsContainer =
    document.getElementById('registrationsContainer');

let currentUser = null;
let currentDepartment = null;
let allEvents = [];
let registeredEventIds = new Set();
let activeFilter = 'All';




function escapeHTML(value) {

    return String(value ?? '').replace(/[&<>"']/g, character => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[character]);

}




function isEligible(event) {

    
    if (
        event.event_category === 'Intramurals' ||
        event.event_category === 'School-wide' ||
        !event.eligible_department_id
    ) {
        return true;
    }

   
    return event.eligible_department_id === currentDepartment;

}




async function loadStudentDashboard() {

    try {

        const {
            data: sessionData,
            error: sessionError
        } = await supabase.auth.getSession();

        if (sessionError || !sessionData.session) {

            window.location.href = 'index.html';
            return;

        }

        currentUser = sessionData.session.user;

        const { data: profile, error } = await supabase
            .from('profiles')
            .select(`
                full_name,
                student_id,
                email,
                department_id,
                role
            `)
            .eq('id', currentUser.id)
            .single();

        if (error) throw error;

        if (profile.role === 'admin') {

            window.location.href = 'admin-dashboard.html';
            return;

        }

        const name = profile.full_name || 'Student';

        currentDepartment = profile.department_id;

        const initials = name
            .split(' ')
            .filter(Boolean)
            .map(word => word[0])
            .slice(0, 2)
            .join('')
            .toUpperCase();

        if (studentName) studentName.textContent = name;

        if (topbarName) topbarName.textContent = name;

        if (profileInitials) {
            profileInitials.textContent = initials || 'S';
        }

        if (infoName) infoName.textContent = name;

        if (infoStudentId) {
            infoStudentId.textContent =
                profile.student_id || 'Not provided';
        }

        if (infoEmail) {
            infoEmail.textContent =
                profile.email || currentUser.email || 'Not available';
        }

        if (infoDepartment) {

            if (currentDepartment) {

                const { data: department, error: departmentError } =
                    await supabase
                        .from('departments')
                        .select('name')
                        .eq('code', currentDepartment)
                        .single();

                if (!departmentError && department) {

                    infoDepartment.textContent =
                        currentDepartment + ' - ' + department.name;

                } else {

                    infoDepartment.textContent = currentDepartment;

                }

            } else {

                infoDepartment.textContent = 'No department assigned';

            }

        }

        await loadEvents();
        await loadMyRegistrations();

    } catch (error) {

        console.error('STUDENT DASHBOARD ERROR:', error);

        if (profileMessage) {

            profileMessage.textContent =
                'Dashboard error: ' + error.message;

        }

    }

}




async function loadEvents() {

    if (!eventsContainer) return;

    eventsContainer.innerHTML = 'Loading events...';

    const { data, error } = await supabase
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

        console.error('FAILED TO LOAD EVENTS:', error);

        eventsContainer.innerHTML = `
            <div class="empty-state">
                <h3>Unable to Load Events</h3>
                <p>${escapeHTML(error.message)}</p>
            </div>
        `;

        return;

    }

    allEvents = data || [];

    displayEvents();

}




function getFilteredEvents() {

    if (activeFilter === 'All') {
        return allEvents;
    }

    if (activeFilter === 'Intramurals') {

        return allEvents.filter(event =>
            event.event_category === 'Intramurals'
        );

    }

    return allEvents.filter(event =>

        event.eligible_department_id === activeFilter ||

        event.event_category === 'School-wide' ||

        event.eligible_department_id === null

    );

}




function displayEvents() {

    if (!eventsContainer) return;

    const events = getFilteredEvents();

    if (events.length === 0) {

        eventsContainer.innerHTML = `
            <div class="empty-state">
                <h3>No Events Found</h3>
                <p>
                    There are currently no events available
                    in this category.
                </p>
            </div>
        `;

        return;

    }

    eventsContainer.innerHTML = events.map(event => {

        const eligible = isEligible(event);

        const isRegistered =
            registeredEventIds.has(event.event_id);

        const canRegister =
            eligible &&
            event.status === 'upcoming' &&
            !isRegistered;

        let buttonText = 'Register Now';

        if (isRegistered) {

            buttonText = 'Already Registered';

        } else if (!eligible) {

            buttonText = 'Not Eligible';

        } else if (event.status !== 'upcoming') {

            buttonText = 'Registration Closed';

        }

        const department =
            event.eligible_department_id || 'All Departments';

        return `
            <div class="event-card">

                <div class="event-card-content">

                    <span class="event-category">
                        ${escapeHTML(event.event_category || 'School Event')}
                    </span>

                    <h3>${escapeHTML(event.event_name)}</h3>

                    <p>
                        ${escapeHTML(
                            event.description ||
                            'No event description available.'
                        )}
                    </p>

                    <div class="event-details">

                        <span>
                            📅 Schedule:
                            ${escapeHTML(event.schedule || 'TBA')}
                        </span>

                        <span>
                            📍 Venue:
                            ${escapeHTML(event.venue || 'Quadrangle')}
                        </span>

                        <span>
                            🏫 Department:
                            ${escapeHTML(department)}
                        </span>

                        <span>
                            Status:
                            ${escapeHTML(event.status)}
                        </span>

                    </div>

                    <button
                        class="register-event-button"
                        data-event-id="${event.event_id}"
                        ${!canRegister ? 'disabled' : ''}>

                        ${buttonText}

                    </button>

                </div>

            </div>
        `;

    }).join('');

}




document.querySelectorAll('[data-filter]').forEach(button => {

    button.addEventListener('click', () => {

        activeFilter = button.dataset.filter;

      
        document.querySelectorAll('[data-filter]').forEach(btn => {
            btn.classList.remove('active');
        });

        button.classList.add('active');

        displayEvents();

    });

});




if (eventsContainer) {

    eventsContainer.addEventListener('click', async (e) => {

        const button =
            e.target.closest('.register-event-button');

        if (!button || button.disabled) return;

        const eventId = Number(button.dataset.eventId);

        const selectedEvent = allEvents.find(event =>
            event.event_id === eventId
        );

        if (!selectedEvent) return;

        if (!isEligible(selectedEvent)) {

            alert('This event is not available for your department.');

            return;

        }

        if (selectedEvent.status !== 'upcoming') {

            alert('Registration is only available for upcoming events.');

            return;

        }

        if (registeredEventIds.has(eventId)) {

            alert('You are already registered for this event.');

            return;

        }

        button.disabled = true;
        button.textContent = 'Registering...';

        try {

            const { error } = await supabase
                .from('event_registrations')
                .insert([{
                    user_id: currentUser.id,
                    event_id: eventId
                }]);

            if (error) throw error;

            registeredEventIds.add(eventId);

            alert('Successfully registered for this event!');

            await loadMyRegistrations();

            displayEvents();

        } catch (error) {

            console.error('REGISTRATION ERROR:', error);

            if (error.code === '23505') {

                alert('You are already registered for this event.');

                registeredEventIds.add(eventId);

                displayEvents();

            } else {

                alert('Registration failed: ' + error.message);

                button.disabled = false;
                button.textContent = 'Register Now';

            }

        }

    });

}




async function loadMyRegistrations() {

    if (!registrationsContainer || !currentUser) return;

    registrationsContainer.innerHTML = 'Loading registrations...';

    const { data, error } = await supabase
        .from('event_registrations')
        .select(`
            registration_id,
            event_id,
            registration_date,
            events (
                event_name,
                schedule,
                venue,
                event_category,
                status
            )
        `)
        .eq('user_id', currentUser.id)
        .order('registration_date', { ascending: false });

    if (error) {

        console.error('REGISTRATION ERROR:', error);

        registrationsContainer.innerHTML =
            'Unable to load registrations: ' +
            escapeHTML(error.message);

        return;

    }

    const registrations = data || [];

    
    registeredEventIds = new Set(
        registrations.map(registration => registration.event_id)
    );

    displayEvents();

    if (registrations.length === 0) {

        registrationsContainer.innerHTML = `
            <div class="empty-state">
                <h3>No Registrations Yet</h3>
                <p>
                    Your registered events will appear here.
                </p>
            </div>
        `;

        return;

    }

    registrationsContainer.innerHTML = registrations.map(registration => {

        const event = registration.events;

        if (!event) return '';

        return `
            <div class="registration-card">

                <h3>${escapeHTML(event.event_name)}</h3>

                <p>
                    Category:
                    ${escapeHTML(event.event_category || 'School Event')}
                </p>

                <p>
                    Schedule:
                    ${escapeHTML(event.schedule || 'TBA')}
                </p>

                <p>
                    Venue:
                    ${escapeHTML(event.venue || 'Quadrangle')}
                </p>

                <p>
                    Status:
                    ${escapeHTML(event.status)}
                </p>

            </div>
        `;

    }).join('');

}




if (logoutButton) {

    logoutButton.addEventListener('click', async () => {

        logoutButton.disabled = true;
        logoutButton.textContent = 'Logging out...';

        const { error } = await supabase.auth.signOut();

        if (error) {

            console.error('LOGOUT ERROR:', error);

            alert('Unable to logout: ' + error.message);

            logoutButton.disabled = false;
            logoutButton.textContent = 'Logout';

            return;

        }

        window.location.href = 'index.html';

    });

}




loadStudentDashboard();
